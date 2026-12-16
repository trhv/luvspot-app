# LuvSpot Testing & E2E QA Guide

## 1. Automated Verification Suite

Run all automated checks from the repository root:

```bash
# Unit & lifecycle tests across @luvspot/shared, @luvspot/mobile, and @luvspot/functions
npm test

# Watch mode during development
npm run test:watch

# TypeScript strict type-checking across all workspaces
npm run typecheck

# Compile Firebase Cloud Functions
npm run build:functions

# Expo project health check
npm run doctor
```

### What Is Covered Automatically

- **`packages/shared/__tests__/`**
  - `firebase.test.ts` — Firebase config parsing & placeholder rejection
  - `catalogSeed.test.ts` — Integrity of all 12 Hebrew catalog items & 6 add-on chips
  - `authService.test.ts` — Registration, profile normalization, preference updates, account deletion (reauth + couple cleanup + user deletion), Hebrew auth error mapping
  - `coupleService.test.ts` — Unambiguous 6-character invite code generation/normalization, invite reuse vs regeneration, join validations (length, expired, self-join, activation), partner lookup, unpairing
  - `appointmentService.test.ts` — Validation, addon deduplication, 200-char notes cap, accept/decline/reschedule mutations with `updatedByUid`, Firestore error mapping
  - `appointmentLifecycle.test.ts` — Dashboard/history categorization, sorting, and full two-partner negotiation lifecycle (`pending` -> `rescheduled` -> `accepted` -> `completed`)
- **`backend/functions/__tests__/`**
  - `notifications.test.ts` — Expo push token validation, discreet vs detailed Hebrew copy, recipient resolution across create/reschedule/accept/cancel (including self-cancel), Expo Push API dispatch, and automatic `DeviceNotRegistered` token cleanup
- **`apps/mobile/__tests__/`**
  - `dateUtils.test.ts` — 14-day Hebrew calendar labels, 6 preset time slots, timestamp formatting, and countdown labels

---

## 2. Two-Device Manual E2E Checklist (Live Firebase)

Prerequisites:
1. Copy `.env.example` to `apps/mobile/.env` and fill in your Firebase web config + `EXPO_PUBLIC_EAS_PROJECT_ID`.
2. Deploy `backend/firestore.rules` and `backend/functions` to your Firebase project.
3. Run the app on two separate devices (or one physical device via Expo Go + one browser/emulator) using two distinct test accounts (**Partner A** & **Partner B**).

### Test Flow

1. **Auth & RTL**
   - [ ] Launch app on both devices: verify Hebrew RTL alignment, warm cream/terracotta palette, and safe-area margins.
   - [ ] Register **Partner A** (`partnerA@test.com`) and **Partner B** (`partnerB@test.com`).
   - [ ] Confirm both land on `/(auth)/pairing` because `coupleId === null`.

2. **Couple Pairing**
   - [ ] On **Partner A**, verify a 6-character code appears under *"הזמנת בן/בת זוג"*.
   - [ ] Tap *"שיתוף הזמנה בוואטסאפ"* and confirm the native share sheet opens with the Hebrew invite text + code.
   - [ ] On **Partner B**, switch to *"יש לי קוד הזמנה"*, enter Partner A's code (try lowercase/spaces to verify normalization), and submit.
   - [ ] Confirm **both** Partner A (automatically via real-time listener) and Partner B navigate to the Home Dashboard and display each other's names in the connection badge.

3. **3-Step Booking Wizard**
   - [ ] On **Partner A**, tap **"+ שריין/י תור חדש"**.
   - [ ] Step 1: Pick tomorrow's date and a preset time (plus test *"שעה מותאמת אישית"*).
   - [ ] Step 2: Select a catalog item (and verify *"+ בקשה מותאמת אישית"* inline input works).
   - [ ] Step 3: Select 2 add-on chips, add a short note, verify the ticket preview, and submit.
   - [ ] Verify **Partner B** receives a discreet push notification (`LuvSpot 📅`) and immediately sees the **Action Required Banner** on Home Dashboard.

4. **Negotiation Flow (Reschedule -> Accept -> Cancel)**
   - [ ] On **Partner B**, tap *"בוא/י נזיז שעה 🕒"*, pick a different time, and submit.
   - [ ] Verify the Action Required Banner moves from **Partner B** to **Partner A**, and **Partner A** receives a push notification.
   - [ ] On **Partner A**, tap *"מאשר/ת בכיף ✓"*.
   - [ ] Verify both devices now show the **Confirmed Next Appointment Card** with countdown badge, and **Partner B** receives a confirmation push.
   - [ ] Create a second appointment and cancel it from **Partner A** (creator) -> verify **Partner B** receives the cancellation push and the appointment disappears from active lists.

5. **Privacy, Biometrics & Store Compliance**
   - [ ] In **Settings**, toggle **Discreet Notifications** off, book a test spot, and confirm the push notification includes the selection title. Toggle back on.
   - [ ] On a physical device with Face ID / Fingerprint enrolled, enable **Biometric App Lock**, relaunch/background the app, and confirm `BiometricGate` blocks access until authenticated.
   - [ ] Test **Unpair** -> confirm user returns to `/(auth)/pairing`.
   - [ ] Test **Delete Account** with current password -> confirm user document and Firebase Auth account are deleted and app returns to `/(auth)/login`.
