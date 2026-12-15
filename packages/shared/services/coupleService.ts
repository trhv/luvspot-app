import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type { CoupleRoom, UserProfile } from '../types/models';
import { updateUserCoupleId } from './authService';
import { getFirebaseDb } from './firebase';

const COUPLES_COLLECTION = 'couples';
const INVITE_CODE_LENGTH = 6;
// Excludes visually ambiguous characters (0, O, 1, I)
const INVITE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const INVITE_TTL_MS = 48 * 60 * 60 * 1000; // 48 hours

export type CoupleUserIdentity = Pick<UserProfile, 'uid' | 'displayName'>;

export function generateInviteCode(length = INVITE_CODE_LENGTH): string {
  let code = '';
  for (let i = 0; i < length; i += 1) {
    const index = Math.floor(Math.random() * INVITE_CODE_ALPHABET.length);
    code += INVITE_CODE_ALPHABET[index];
  }
  return code;
}

export function normalizeInviteCode(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, INVITE_CODE_LENGTH);
}

async function generateUniqueInviteCode(): Promise<string> {
  const db = getFirebaseDb();
  const couplesRef = collection(db, COUPLES_COLLECTION);

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const candidate = generateInviteCode();
    const existing = await getDocs(
      query(
        couplesRef,
        where('inviteCode', '==', candidate),
        where('status', '==', 'pending'),
        limit(1)
      )
    );

    if (existing.empty) {
      return candidate;
    }
  }

  return generateInviteCode();
}

export async function findActivePendingInvite(
  uid: string
): Promise<CoupleRoom | null> {
  const db = getFirebaseDb();
  const couplesRef = collection(db, COUPLES_COLLECTION);
  const snapshot = await getDocs(
    query(
      couplesRef,
      where('partner1Uid', '==', uid),
      where('status', '==', 'pending'),
      limit(5)
    )
  );

  const now = Date.now();
  for (const docSnap of snapshot.docs) {
    const data = docSnap.data() as CoupleRoom;
    if (data.inviteExpiresAt > now) {
      return {
        ...data,
        coupleId: docSnap.id,
      };
    }
  }

  return null;
}

/**
 * Returns an existing valid pending couple invite for this user, or creates a fresh one.
 */
export async function getOrCreateCoupleInvite(
  user: CoupleUserIdentity,
  options?: { forceNew?: boolean }
): Promise<CoupleRoom> {
  if (!options?.forceNew) {
    const existing = await findActivePendingInvite(user.uid);
    if (existing) {
      return existing;
    }
  }

  const db = getFirebaseDb();
  const coupleRef = doc(collection(db, COUPLES_COLLECTION));
  const now = Date.now();
  const inviteCode = await generateUniqueInviteCode();

  const room: CoupleRoom = {
    coupleId: coupleRef.id,
    partner1Uid: user.uid,
    partner1Name: user.displayName || 'בן/בת זוג',
    partner2Uid: null,
    partner2Name: null,
    inviteCode,
    inviteExpiresAt: now + INVITE_TTL_MS,
    status: 'pending',
    createdAt: now,
  };

  await setDoc(coupleRef, room);
  return room;
}

/**
 * Validates a 6-character invite code, activates the couple room,
 * and links the joining user's profile to the coupleId.
 */
export async function joinCoupleByCode(
  user: CoupleUserIdentity,
  rawCode: string
): Promise<CoupleRoom> {
  const code = normalizeInviteCode(rawCode);

  if (code.length !== INVITE_CODE_LENGTH) {
    throw new Error('יש להזין קוד הזמנה מלא בן 6 תווים.');
  }

  const db = getFirebaseDb();
  const couplesRef = collection(db, COUPLES_COLLECTION);
  const snapshot = await getDocs(
    query(
      couplesRef,
      where('inviteCode', '==', code),
      where('status', '==', 'pending'),
      limit(1)
    )
  );

  if (snapshot.empty) {
    throw new Error('קוד ההזמנה לא נמצא או שכבר נוצל. בדקו את הקוד ונסו שוב.');
  }

  const docSnap = snapshot.docs[0];
  const room = {
    ...(docSnap.data() as CoupleRoom),
    coupleId: docSnap.id,
  };

  if (room.inviteExpiresAt <= Date.now()) {
    throw new Error('תוקף קוד ההזמנה פג. בקשו מבן/בת הזוג ליצור קוד חדש.');
  }

  if (room.partner1Uid === user.uid) {
    throw new Error('לא ניתן להצטרף באמצעות קוד ההזמנה שיצרתם בעצמכם.');
  }

  if (room.partner2Uid && room.partner2Uid !== user.uid) {
    throw new Error('חדר זוגי זה כבר מלא.');
  }

  const partner2Name = user.displayName || 'בן/בת זוג';
  await updateDoc(doc(db, COUPLES_COLLECTION, room.coupleId), {
    partner2Uid: user.uid,
    partner2Name,
    status: 'active',
  });

  await updateUserCoupleId(user.uid, room.coupleId);

  return {
    ...room,
    partner2Uid: user.uid,
    partner2Name,
    status: 'active',
  };
}

export async function getCoupleRoom(
  coupleId: string
): Promise<CoupleRoom | null> {
  const db = getFirebaseDb();
  const snapshot = await getDoc(doc(db, COUPLES_COLLECTION, coupleId));
  if (!snapshot.exists()) {
    return null;
  }
  return {
    ...(snapshot.data() as CoupleRoom),
    coupleId: snapshot.id,
  };
}

export function getPartnerInfo(
  room: CoupleRoom,
  currentUid: string
): { partnerUid: string | null; partnerName: string | null } {
  if (room.partner1Uid === currentUid) {
    return {
      partnerUid: room.partner2Uid,
      partnerName: room.partner2Name,
    };
  }
  if (room.partner2Uid === currentUid) {
    return {
      partnerUid: room.partner1Uid,
      partnerName: room.partner1Name,
    };
  }
  return { partnerUid: null, partnerName: null };
}

export function subscribeToCoupleRoom(
  coupleId: string,
  onRoom: (room: CoupleRoom | null) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  const coupleRef = doc(db, COUPLES_COLLECTION, coupleId);

  return onSnapshot(
    coupleRef,
    (snapshot) => {
      if (!snapshot.exists()) {
        onRoom(null);
        return;
      }
      onRoom({
        ...(snapshot.data() as CoupleRoom),
        coupleId: snapshot.id,
      });
    },
    (error) => {
      onError?.(error);
    }
  );
}

export async function unpairFromCouple(uid: string): Promise<void> {
  await updateUserCoupleId(uid, null);
}
