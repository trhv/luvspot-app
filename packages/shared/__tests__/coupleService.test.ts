import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CoupleRoom } from '../types/models';

const firestoreMocks = vi.hoisted(() => ({
  collection: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  limit: vi.fn(),
  onSnapshot: vi.fn(),
  query: vi.fn(),
  setDoc: vi.fn(),
  updateDoc: vi.fn(),
  where: vi.fn(),
}));

const authServiceMocks = vi.hoisted(() => ({
  updateUserCoupleId: vi.fn(),
}));

vi.mock('firebase/firestore', () => firestoreMocks);
vi.mock('../services/authService', () => authServiceMocks);
vi.mock('../services/firebase', () => ({
  getFirebaseDb: () => ({ __mockDb: true }),
}));

import {
  generateInviteCode,
  getOrCreateCoupleInvite,
  getPartnerInfo,
  joinCoupleByCode,
  normalizeInviteCode,
  unpairFromCouple,
} from '../services/coupleService';

describe('coupleService', () => {
  beforeEach(() => {
    firestoreMocks.collection.mockImplementation((_db, col) => ({ path: col }));
    firestoreMocks.doc.mockImplementation((...args) => {
      if (args.length === 1) {
        return { id: 'couple-generated-1', path: 'couples/couple-generated-1' };
      }
      return { id: args[2], path: `${args[1]}/${args[2]}` };
    });
    firestoreMocks.query.mockImplementation((...args) => ({ query: args }));
    firestoreMocks.where.mockImplementation((...args) => ({ where: args }));
    firestoreMocks.limit.mockImplementation((n) => ({ limit: n }));
  });

  describe('invite code generation and normalization', () => {
    it('generates 6-char uppercase codes excluding ambiguous characters (0, O, 1, I)', () => {
      for (let i = 0; i < 50; i += 1) {
        const code = generateInviteCode();
        expect(code).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/);
      }
    });

    it('strips non-alphanumeric chars, uppercases, and truncates to 6 chars', () => {
      expect(normalizeInviteCode(' luv-429 ')).toBe('LUV429');
      expect(normalizeInviteCode('ab12cd999')).toBe('AB12CD');
      expect(normalizeInviteCode('k9!p4@m2')).toBe('K9P4M2');
    });
  });

  describe('getPartnerInfo', () => {
    const room: CoupleRoom = {
      coupleId: 'c1',
      partner1Uid: 'u1',
      partner1Name: 'אריאל',
      partner2Uid: 'u2',
      partner2Name: 'נועה',
      inviteCode: 'LUV429',
      inviteExpiresAt: Date.now() + 10_000,
      status: 'active',
      createdAt: Date.now(),
    };

    it('returns partner2 info when viewed by partner1', () => {
      expect(getPartnerInfo(room, 'u1')).toEqual({
        partnerUid: 'u2',
        partnerName: 'נועה',
      });
    });

    it('returns partner1 info when viewed by partner2', () => {
      expect(getPartnerInfo(room, 'u2')).toEqual({
        partnerUid: 'u1',
        partnerName: 'אריאל',
      });
    });

    it('returns nulls for an unrelated user', () => {
      expect(getPartnerInfo(room, 'u-stranger')).toEqual({
        partnerUid: null,
        partnerName: null,
      });
    });
  });

  describe('getOrCreateCoupleInvite', () => {
    it('reuses an existing non-expired pending invite by default', async () => {
      const futureExpiry = Date.now() + 3600_000;
      firestoreMocks.getDocs.mockResolvedValueOnce({
        docs: [
          {
            id: 'existing-couple',
            data: () => ({
              partner1Uid: 'u1',
              partner1Name: 'אריאל',
              partner2Uid: null,
              partner2Name: null,
              inviteCode: 'K9P4M2',
              inviteExpiresAt: futureExpiry,
              status: 'pending',
              createdAt: Date.now() - 1000,
            }),
          },
        ],
      });

      const room = await getOrCreateCoupleInvite({
        uid: 'u1',
        displayName: 'אריאל',
      });

      expect(room.coupleId).toBe('existing-couple');
      expect(room.inviteCode).toBe('K9P4M2');
      expect(firestoreMocks.setDoc).not.toHaveBeenCalled();
    });

    it('creates a new invite room when forceNew is true', async () => {
      firestoreMocks.getDocs.mockResolvedValueOnce({ empty: true, docs: [] });
      firestoreMocks.setDoc.mockResolvedValue(undefined);

      const room = await getOrCreateCoupleInvite(
        { uid: 'u1', displayName: 'אריאל' },
        { forceNew: true }
      );

      expect(room.coupleId).toBe('couple-generated-1');
      expect(room.status).toBe('pending');
      expect(room.partner1Uid).toBe('u1');
      expect(room.partner2Uid).toBeNull();
      expect(room.inviteCode).toHaveLength(6);
      expect(room.inviteExpiresAt).toBeGreaterThan(room.createdAt);
      expect(firestoreMocks.setDoc).toHaveBeenCalledTimes(1);
    });
  });

  describe('joinCoupleByCode', () => {
    it('rejects incomplete invite codes before querying Firestore', async () => {
      await expect(
        joinCoupleByCode({ uid: 'u2', displayName: 'נועה' }, 'AB12')
      ).rejects.toThrow('6 תווים');
      expect(firestoreMocks.getDocs).not.toHaveBeenCalled();
    });

    it('rejects unknown or already-used invite codes', async () => {
      firestoreMocks.getDocs.mockResolvedValueOnce({ empty: true, docs: [] });

      await expect(
        joinCoupleByCode({ uid: 'u2', displayName: 'נועה' }, 'LUV429')
      ).rejects.toThrow('לא נמצא');
    });

    it('rejects expired invite codes', async () => {
      firestoreMocks.getDocs.mockResolvedValueOnce({
        empty: false,
        docs: [
          {
            id: 'c-expired',
            data: () => ({
              partner1Uid: 'u1',
              partner1Name: 'אריאל',
              partner2Uid: null,
              partner2Name: null,
              inviteCode: 'LUV429',
              inviteExpiresAt: Date.now() - 1000,
              status: 'pending',
              createdAt: Date.now() - 10_000,
            }),
          },
        ],
      });

      await expect(
        joinCoupleByCode({ uid: 'u2', displayName: 'נועה' }, 'LUV429')
      ).rejects.toThrow('תוקף קוד ההזמנה פג');
    });

    it('blocks a user from joining their own invite code', async () => {
      firestoreMocks.getDocs.mockResolvedValueOnce({
        empty: false,
        docs: [
          {
            id: 'c-self',
            data: () => ({
              partner1Uid: 'u1',
              partner1Name: 'אריאל',
              partner2Uid: null,
              partner2Name: null,
              inviteCode: 'LUV429',
              inviteExpiresAt: Date.now() + 60_000,
              status: 'pending',
              createdAt: Date.now(),
            }),
          },
        ],
      });

      await expect(
        joinCoupleByCode({ uid: 'u1', displayName: 'אריאל' }, 'luv-429')
      ).rejects.toThrow('שיצרתם בעצמכם');
    });

    it('activates the couple room and updates partner2 coupleId on valid code', async () => {
      firestoreMocks.getDocs.mockResolvedValueOnce({
        empty: false,
        docs: [
          {
            id: 'c-active',
            data: () => ({
              partner1Uid: 'u1',
              partner1Name: 'אריאל',
              partner2Uid: null,
              partner2Name: null,
              inviteCode: 'LUV429',
              inviteExpiresAt: Date.now() + 60_000,
              status: 'pending',
              createdAt: Date.now(),
            }),
          },
        ],
      });
      firestoreMocks.updateDoc.mockResolvedValue(undefined);
      authServiceMocks.updateUserCoupleId.mockResolvedValue(undefined);

      const joined = await joinCoupleByCode(
        { uid: 'u2', displayName: 'נועה' },
        ' luv-429 '
      );

      expect(joined).toMatchObject({
        coupleId: 'c-active',
        partner1Uid: 'u1',
        partner2Uid: 'u2',
        partner2Name: 'נועה',
        status: 'active',
      });
      expect(firestoreMocks.updateDoc).toHaveBeenCalledWith(
        { id: 'c-active', path: 'couples/c-active' },
        { partner2Uid: 'u2', partner2Name: 'נועה', status: 'active' }
      );
      expect(authServiceMocks.updateUserCoupleId).toHaveBeenCalledWith(
        'u2',
        'c-active'
      );
    });
  });

  it('unpairs a user by clearing their coupleId', async () => {
    authServiceMocks.updateUserCoupleId.mockResolvedValue(undefined);
    await unpairFromCouple('u2');
    expect(authServiceMocks.updateUserCoupleId).toHaveBeenCalledWith('u2', null);
  });
});
