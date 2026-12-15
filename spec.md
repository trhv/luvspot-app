# Technical Specification & PRD: LuvSpot (Cross-Platform Mobile & Web Monorepo)

## 1. Product Overview & Branding

* **App Name:** LuvSpot
* **Tagline (HE):** לשריין זמן איכות זוגי, בסטייל. (Schedule intimacy, playfully.)
* **Package / Bundle Identifier (Android & iOS):** `com.luvspot.app`
* **Target Platforms:**
  * **Phase 1 (MVP):** Android & iOS (via Expo React Native single codebase).
  * **Phase 2 (Future):** Web App / Landing Page (`apps/web`) sharing business logic via `packages/shared`.
* **Primary Language & Localization:** Hebrew (RTL layout enforced by default), structured with clean i18n keys to allow future English (LTR) support.
* **Design Aesthetic:** Modern Wellness & Boutique Spa (warm cream `#FAF8F5`, deep charcoal `#1E1E24`, muted terracotta/rose `#C86D6D`, soft sage `#7A9E7E`). Clean, rounded cards, minimalist vector icons, zero explicit/NSFW imagery.
* **Core Value Proposition:** LuvSpot removes friction, routine fatigue, and awkwardness from initiating intimacy by turning requests into structured, playful appointments with customizable options (date, time, position/activity, add-ons) and a low-pressure approval/reschedule flow.

---

## 2. Tech Stack & Cross-Platform Architecture

* **Repository Structure:** npm/pnpm Workspaces Monorepo (`luvspot`).
* **Mobile Framework (`apps/mobile`):** React Native (Expo SDK 52+) with TypeScript (`strict: true`).
* **Routing:** Expo Router (file-based navigation).
* **Styling & UI:** NativeWind (Tailwind CSS for React Native) + `lucide-react-native` for clean vector icons.
* **Cross-Platform Mobile Standards (Android & iOS):**
  * Wrap all screens with `SafeAreaView` from `react-native-safe-area-context` (supports iPhone Dynamic Island/Notch & Android edge-to-edge).
  * Configure `I18nManager.allowRTL(true)` and `I18nManager.forceRTL(true)` at root entry point.
  * Configure `ios.infoPlist.NSFaceIDUsageDescription` in `app.json` for iOS FaceID support alongside Android BiometricPrompt.
* **Shared Package (`packages/shared`):** Pure TypeScript package (`@luvspot/shared`) containing Firestore data interfaces, Firebase service layers, custom React hooks, theme tokens, and seed catalog data so `apps/mobile` and future `apps/web` share identical logic.
* **Backend & Database (`backend/functions`):** Firebase:
  * **Firebase Auth:** Email/Password, Google Sign-In, and Apple Sign-In ready.
  * **Cloud Firestore:** Real-time data synchronization between partners (works seamlessly across Android <-> iOS pairs).
  * **Expo Push Service + FCM / APNs:** Discreet push notifications across Android and iOS.
  * **Firebase Cloud Functions (Node.js/TypeScript):** Trigger push notifications on appointment creation and status updates.
* **Device Security:** `expo-local-authentication` (Android Fingerprint/PIN & iOS FaceID/TouchID).

---

## 3. Monorepo Folder Structure

```text
luvspot/                        # Root GitHub Repository (Monorepo)
├── apps/
│   ├── mobile/                 # Mobile App (Android + iOS via Expo React Native)
│   │   ├── app/                # Expo Router (file-based navigation)
│   │   │   ├── _layout.tsx     # Root Layout (RTL, Biometric/FaceID Gate, Auth, SafeArea)
│   │   │   ├── (auth)/         # Auth & Couple Pairing stack
│   │   │   │   ├── login.tsx   # LuvSpot Login / Register screen
│   │   │   │   └── pairing.tsx # 6-digit code generation & partner linking
│   │   │   ├── (tabs)/         # Main Bottom Tab Navigator
│   │   │   │   ├── _layout.tsx # Tab bar config (Home, History, Settings)
│   │   │   │   ├── index.tsx   # Home Dashboard (Upcoming spot, Pending actions, CTA)
│   │   │   │   ├── history.tsx # Past completed appointments
│   │   │   │   └── settings.tsx# Discreet notifications, Biometric lock, Unpair, Delete Account
│   │   │   └── booking/        # Booking & Negotiation flows
│   │   │       ├── new.tsx     # 3-Step Spot Booking Wizard (Time -> Menu -> Add-ons)
│   │   │       └── [id].tsx    # Spot Details, Accept, Reschedule, Counter-Propose
│   │   ├── components/         # Mobile-specific UI components
│   │   │   ├── ui/             # Button, Card, Chip, Modal, Input
│   │   │   ├── booking/        # DateSlotPicker, CatalogGrid, AddonSelector
│   │   │   └── dashboard/      # NextAppointmentCard, BiometricGate
│   │   ├── assets/             # App icons, Adaptive icons (Android), Splash Screen
│   │   ├── app.json            # Expo config (com.luvspot.app for android & ios)
│   │   ├── tailwind.config.js  # NativeWind config
│   │   └── package.json
│   │
│   └── web/                    # Future Website / Landing Page / Web App (Next.js)
│       └── README.md           # Placeholder for Phase 2
│
├── packages/
│   └── shared/                 # Shared internal package (@luvspot/shared)
│       ├── types/
│       │   └── models.ts       # UserProfile, CoupleRoom, Appointment, CatalogItem
│       ├── constants/
│       │   ├── theme.ts        # Color palette & design tokens
│       │   ├── catalogSeed.ts  # Initial 12 Hebrew catalog items & addon chips
│       │   └── strings.ts      # Localized Hebrew UI strings (i18n ready)
│       ├── services/
│       │   ├── firebase.ts     # Firebase initialization
│       │   ├── authService.ts  # Auth, profile & account deletion helpers
│       │   ├── coupleService.ts# Pairing logic & invite code validation
│       │   └── appointmentService.ts # CRUD & real-time listeners for appointments
│       ├── hooks/
│       │   ├── useAuth.ts
│       │   ├── useCouple.ts
│       │   └── useAppointments.ts
│       ├── index.ts            # Barrel exports
│       └── package.json
│
├── backend/
│   ├── firestore.rules         # Security rules enforcing couple-only access
│   └── functions/              # Firebase Cloud Functions
│       ├── src/
│       │   └── index.ts        # Push notification triggers (FCM + APNs via Expo)
│       └── package.json
│
├── .env.example                # Environment variables template
├── .gitignore
├── package.json                # Workspace root config
└── SPEC.md                     # This specification document
```

---

## 4. Data Models (`packages/shared/types/models.ts`)

### 4.1 `users` Collection (`users/{uid}`)

```typescript
export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  coupleId: string | null;
  pushToken: string | null; // Expo Push Token (works seamlessly for both Android & iOS)
  preferences: {
    discreetNotifications: boolean; // Default: true
    biometricLockEnabled: boolean;  // Default: false
  };
  createdAt: number; // Unix timestamp
}
```

### 4.2 `couples` Collection (`couples/{coupleId}`)

```typescript
export interface CoupleRoom {
  coupleId: string;
  partner1Uid: string;
  partner1Name: string;
  partner2Uid: string | null;
  partner2Name: string | null;
  inviteCode: string; // 6-char uppercase alphanumeric (e.g., "LUV429")
  inviteExpiresAt: number;
  status: 'pending' | 'active';
  createdAt: number;
}
```

### 4.3 `appointments` Sub-collection (`couples/{coupleId}/appointments/{appointmentId}`)

```typescript
export type AppointmentStatus =
  | 'pending'      // Waiting for recipient's response
  | 'accepted'     // Confirmed by both partners
  | 'rescheduled'  // Recipient proposed a new time/change
  | 'declined'     // Cancelled/postponed
  | 'completed';   // Past scheduled time

export interface Appointment {
  appointmentId: string;
  createdByUid: string;
  assignedToUid: string;
  scheduledAt: number; // Unix timestamp
  durationMinutes: number; // Default: 30
  status: AppointmentStatus;
  selection: {
    categoryId: string;
    title: string;        // e.g., "כפיות מפנקות", "הפתעה (לבחירתך)"
    isCustom: boolean;
    addons: string[];     // e.g., ["עיסוי מקדים", "בלי טלפונים"]
  };
  notes: string | null;   // Max 200 chars
  proposedNewTime: number | null;
  updatedAt: number;
  createdAt: number;
}
```

### 4.4 `catalog_items` Collection (`catalog_items/{itemId}`)

```typescript
export interface CatalogItem {
  itemId: string;
  titleHe: string;
  descriptionHe: string;
  iconName: string; // Lucide icon name
  category: 'positions' | 'vibes' | 'quickie' | 'surprise';
  isActive: boolean;
  sortOrder: number;
}
```

---

## 5. Seed Data (`packages/shared/constants/catalogSeed.ts`)

Use this exact array to populate the LuvSpot Booking Wizard (and optionally seed Firestore):

```typescript
import { CatalogItem } from '../types/models';

export const SEED_CATALOG: CatalogItem[] = [
  {
    itemId: 'surprise_dealer',
    titleHe: 'הפתעה (לבחירתך)',
    descriptionHe: 'אני שריינתי את השעה, את/ה בוחר/ת את התוכן',
    iconName: 'Sparkles',
    category: 'surprise',
    isActive: true,
    sortOrder: 1,
  },
  {
    itemId: 'vibe_romantic',
    titleHe: 'סלואו ורומנטי',
    descriptionHe: 'בלי למהר, דגש על מגע, קשר עין ואווירה רגועה',
    iconName: 'Heart',
    category: 'vibes',
    isActive: true,
    sortOrder: 2,
  },
  {
    itemId: 'quickie_express',
    titleHe: 'ספוט אקספרס (קוויקי)',
    descriptionHe: 'ממוקד, ספונטני ומלא אנרגיה באמצע היום או לפני השינה',
    iconName: 'Zap',
    category: 'quickie',
    isActive: true,
    sortOrder: 3,
  },
  {
    itemId: 'pos_spoons',
    titleHe: 'כפיות מפנקות',
    descriptionHe: 'קרוב, חמים ואינטימי על הצד',
    iconName: 'Moon',
    category: 'positions',
    isActive: true,
    sortOrder: 4,
  },
  {
    itemId: 'pos_missionary_classic',
    titleHe: 'קלאסי פנים אל פנים',
    descriptionHe: 'הקלאסיקה המוכרת עם חיבור מלא וקשר עין',
    iconName: 'Users',
    category: 'positions',
    isActive: true,
    sortOrder: 5,
  },
  {
    itemId: 'pos_partner_top',
    titleHe: 'השליטה אצלך',
    descriptionHe: 'הצד המוזמן מוביל את הקצב והזווית',
    iconName: 'Crown',
    category: 'positions',
    isActive: true,
    sortOrder: 6,
  },
  {
    itemId: 'pos_doggy_style',
    titleHe: 'מאחור (עמוק ואינטנסיבי)',
    descriptionHe: 'זווית עמוקה ומרגשת, אפשרות לשילוב כריות לנוחות',
    iconName: 'Flame',
    category: 'positions',
    isActive: true,
    sortOrder: 7,
  },
  {
    itemId: 'pos_lotus',
    titleHe: 'לוטוס (ישיבה מחובקת)',
    descriptionHe: 'ישיבה זה מול זו בחיבוק צמוד ואינטימי במיוחד',
    iconName: 'Flower2',
    category: 'positions',
    isActive: true,
    sortOrder: 8,
  },
  {
    itemId: 'pos_edge_bed',
    titleHe: 'קצה המיטה',
    descriptionHe: 'גיוון מרענן המשלב עמידה ושכיבה על קצה המיטה',
    iconName: 'BedDouble',
    category: 'positions',
    isActive: true,
    sortOrder: 9,
  },
  {
    itemId: 'vibe_foreplay_focus',
    titleHe: 'עיסוי ומשחק מקדים ארוך',
    descriptionHe: 'התמקדות בעיסוי, ליטופים והנאה הדדית ללא לחץ',
    iconName: 'HandHeart',
    category: 'vibes',
    isActive: true,
    sortOrder: 10,
  },
  {
    itemId: 'vibe_shower',
    titleHe: 'מקלחת משותפת',
    descriptionHe: 'מים חמים, סבון ואינטימיות מחוץ לחדר השינה',
    iconName: 'Droplets',
    category: 'vibes',
    isActive: true,
    sortOrder: 11,
  },
  {
    itemId: 'vibe_morning',
    titleHe: 'ספוט של בוקר',
    descriptionHe: 'מתחילים את היום בחיוך לפני הקפה והשגרה',
    iconName: 'Sun',
    category: 'vibes',
    isActive: true,
    sortOrder: 12,
  },
];

export const ADDON_CHIPS: string[] = [
  'עיסוי מקדים (10 דק׳)',
  'בלי טלפונים בחדר',
  'מוזיקת רקע',
  'תאורה עמומה / נרות',
  'שמן עיסוי',
  'אחריות מלאה על היוזמה',
];
```

---

## 6. Screen-by-Screen Functional Specifications (`apps/mobile`)

### 6.1 Root & Biometric Gate (`apps/mobile/app/_layout.tsx`)

* Enforce RTL (`I18nManager.forceRTL(true)`).
* Wrap navigation tree in `SafeAreaProvider`.
* Listen to Firebase `onAuthStateChanged`.
* If unauthenticated -> route to `/(auth)/login` (displays **LuvSpot** brand logo & tagline).
* If authenticated but `userProfile.coupleId === null` -> route to `/(auth)/pairing`.
* If `userProfile.preferences.biometricLockEnabled === true` -> render `BiometricGate` until `LocalAuthentication.authenticateAsync()` (Fingerprint / FaceID / PIN) succeeds.

### 6.2 Couple Pairing (`apps/mobile/app/(auth)/pairing.tsx`)

* **Tab 1: "הזמנת בן/בת זוג"**
  * Displays a large, readable 6-character code (e.g., `K9P4M2`).
  * Button: **"שיתוף הזמנה בוואטסאפ"** -> Uses React Native `Share.share()` with text: `"היי, פתחתי לנו יומן זוגי ב-LuvSpot 😉 הקוד לחיבור הוא: [CODE]"`.
  * Listens in real-time to `couples/{coupleId}`: the moment `status` changes to `'active'`, auto-navigates to `/(tabs)/index`.
* **Tab 2: "יש לי קוד הזמנה"**
  * 6-character uppercase input box.
  * Validates code in Firestore (`where('inviteCode', '==', code)` and `status == 'pending'`).
  * Updates `couples/{coupleId}` (`partner2Uid`, `partner2Name`, `status: 'active'`) and updates current user's `coupleId`.

### 6.3 Home Dashboard (`apps/mobile/app/(tabs)/index.tsx`)

* **Top Bar:** **LuvSpot** header + Greeting (`שלום, [שם]`) + Connection badge (`מחובר/ת ל[שם בן/בת הזוג]`).
* **Action Required Banner (Priority 1):**
  * Shown if there is an appointment with `status === 'pending'` where `assignedToUid === currentUser.uid` (or `status === 'rescheduled'` where `createdByUid === currentUser.uid`).
  * Displays requested date/time, chosen title, add-ons, and notes.
  * Quick Action Buttons:
    * **"מאשר/ת בכיף ✓"** -> Sets `status = 'accepted'`.
    * **"בוא/י נזיז שעה 🕒"** -> Opens `/booking/[id]` in reschedule mode.
* **Confirmed Next Appointment Card (Priority 2):**
  * Styled like a clean spa reservation ticket (`NextAppointmentCard.tsx`).
  * Shows Date, Time, Countdown badge (e.g., `"בעוד 3 שעות"`), Selection Title, and Add-ons tags.
* **Empty State:**
  * Friendly message: `"היומן פנוי כרגע. זה הזמן לשריין ספוט מפנק."`
* **Primary CTA:** Large bottom button: **"+ שריין/י תור חדש"** -> navigates to `/booking/new`.

### 6.4 Booking Wizard (`apps/mobile/app/booking/new.tsx`)

A 3-step wizard with a top progress bar:

* **Step 1: Date & Time ("מתי נוח לך?")**
  * Horizontal scrollable date cards for the next 14 days (`היום`, `מחר`, `יום ג׳ 17/12`, etc.).
  * Time slot pills (`21:00`, `21:30`, `22:00`, `22:30`, `23:00`, `07:30`) + **"שעה מותאמת אישית"** button opening `@react-native-community/datetimepicker` (supports both Android Material picker and iOS spinner/inline picker).
* **Step 2: Choose the Treatment ("מה בתפריט?")**
  * 2-column grid (`CatalogGrid.tsx`) of cards from `SEED_CATALOG`.
  * Special card: **"+ בקשה מותאמת אישית"** -> opens inline text input for custom title (`isCustom: true`).
* **Step 3: Add-ons & Receipt Summary ("תוספות וסיכום התור")**
  * Multi-select chips (`AddonSelector.tsx`) from `ADDON_CHIPS`.
  * Optional note input (`הערה קצרה לבן/בת הזוג...`).
  * **LuvSpot Ticket Preview:** Summarizes Date, Time, Selection, and Add-ons.
  * Submit Button: **"שלח/י הזמנה לתור"** -> writes document to `couples/{coupleId}/appointments`, sets `assignedToUid` to partner's UID, and navigates back to Home Dashboard.

### 6.5 Appointment Details & Reschedule (`apps/mobile/app/booking/[id].tsx`)

* Displays full ticket details.
* Allows recipient to:
  * **Accept** (`status: 'accepted'`).
  * **Propose New Time:** Pick alternative date/time -> saves to `proposedNewTime`, updates `scheduledAt`, sets `status: 'rescheduled'`, swaps `assignedToUid` so the other partner can confirm the new time.
  * **Cancel Appointment** (`status: 'declined'`).

### 6.6 Settings & Privacy (`apps/mobile/app/(tabs)/settings.tsx`)

* **Discreet Notifications Switch:**
  * Subtitle explains: `"כשמופעל, ההתראה תוצג כ-'LuvSpot: עדכון חדש ביומן' ללא פרטים מזהים."`
* **Biometric App Lock Switch:**
  * Checks hardware support via `LocalAuthentication.hasHardwareAsync()` before enabling.
* **Unpair Couple Button:**
  * Confirmation alert -> clears `coupleId` on user profile.
* **Delete Account Button (Required for Apple App Store & Google Play compliance):**
  * Confirmation alert -> deletes user data and Firebase Auth account.

---

## 7. Security & Cross-Platform Push Notifications

### 7.1 Firestore Security Rules (`backend/firestore.rules`)

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }

    match /couples/{coupleId} {
      allow create: if request.auth != null;
      allow read, update: if request.auth != null && (
        resource.data.partner1Uid == request.auth.uid ||
        resource.data.partner2Uid == request.auth.uid ||
        resource.data.status == 'pending'
      );

      match /appointments/{appointmentId} {
        allow read, write: if request.auth != null && (
          get(/databases/$(database)/documents/couples/$(coupleId)).data.partner1Uid == request.auth.uid ||
          get(/databases/$(database)/documents/couples/$(coupleId)).data.partner2Uid == request.auth.uid
        );
      }
    }
  }
}
```

### 7.2 Push Notification Logic (`backend/functions/src/index.ts`)

* Trigger on `couples/{coupleId}/appointments/{appointmentId}` (`onWrite`).
* Identify `recipientUid = afterData.assignedToUid`.
* Fetch `users/{recipientUid}` to get `pushToken` and `preferences.discreetNotifications`.
* Send via Expo Push API (`https://exp.host/--/api/v2/push/send`) so a single token format works identically for both **Android (FCM)** and **iOS (APNs)**:
  * If `discreetNotifications === true`:
    * `title`: `"LuvSpot 📅"`
    * `body`: `"יש לך עדכון חדש ביומן הממתין לאישור"`
  * If `discreetNotifications === false`:
    * `title`: `"LuvSpot: הזמנה לתור חדש ✨"`
    * `body`: `"ממתינה לך בקשה לספוט: " + afterData.selection.title`

---

## 8. Store Compliance Checklist (Google Play & Apple App Store)

1. **No Explicit Content:** Maintain minimalist vector icons (`lucide-react-native`) and tasteful Hebrew copy. Do not upload explicit photos or graphic anatomical illustrations.
2. **Store Listing Category:** `Lifestyle`.
3. **Account Deletion:** In-app account deletion flow implemented in `settings.tsx` (mandatory for Apple App Store & Google Play).
4. **Privacy Policy:** Host a static privacy policy URL (can be hosted on future `apps/web`) stating data is encrypted and never shared with third parties.
5. **Release Tracks:**
   * **Android:** Google Play Closed Testing (12 testers for 14 days for new personal accounts) -> Production.
   * **iOS:** Build via EAS Cloud (`eas build --platform ios`) -> Apple TestFlight -> App Store Review.

---

## 9. Step-by-Step Execution Plan for AI Agent (Anti-Gravity)

Execute strictly one milestone at a time. Verify TypeScript compilation (`npx tsc --noEmit`) after each step:

1. **Milestone 1 (Monorepo Skeleton, RTL & Theme):**
   * Initialize npm/pnpm monorepo root (`luvspot`) with `packages/shared` and `apps/mobile` (Expo Router TypeScript, `com.luvspot.app` configured for both `android` and `ios` in `app.json`).
   * Setup NativeWind, `SafeAreaProvider`, `I18nManager.forceRTL(true)`, and `packages/shared/constants/theme.ts`.
   * Build placeholder screens for Login, Pairing, Home Dashboard, Booking Wizard, and Settings with **LuvSpot** branding.
2. **Milestone 2 (Firebase Auth, Biometric Gate & Pairing):**
   * Implement `packages/shared/services/firebase.ts`, `authService.ts`, and `coupleService.ts` (using `EXPO_PUBLIC_FIREBASE_*`).
   * Implement `login.tsx`, `BiometricGate.tsx`, and full 6-digit invite code pairing in `pairing.tsx`.
3. **Milestone 3 (Booking Wizard & Firestore Write):**
   * Implement `packages/shared/services/appointmentService.ts` and the 3-step `apps/mobile/app/booking/new.tsx` using `SEED_CATALOG`.
4. **Milestone 4 (Real-time Dashboard & Negotiation Flow):**
   * Implement real-time hooks (`useCouple`, `useAppointments`) in `packages/shared/hooks/`.
   * Connect `apps/mobile/app/(tabs)/index.tsx` and `apps/mobile/app/booking/[id].tsx` with Accept, Reschedule, and Cancel actions.
5. **Milestone 5 (Cross-Platform Notifications & Account Deletion):**
   * Register Expo Push Tokens (`users/{uid}.pushToken`) for Android/iOS.
   * Implement `backend/functions/src/index.ts`, `backend/firestore.rules`, and in-app account deletion in `settings.tsx`.