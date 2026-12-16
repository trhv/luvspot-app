# LuvSpot

Cross-platform monorepo for **LuvSpot** (`com.luvspot.app`), structured with npm workspaces.

## Monorepo Structure

```text
luvspot/
├── apps/
│   ├── mobile/          # Expo React Native app (Android & iOS) with Expo Router & NativeWind
│   └── web/             # Placeholder for future web app
├── packages/
│   └── shared/          # @luvspot/shared — shared TypeScript types, constants, services & hooks
├── backend/
│   └── functions/       # Placeholder for future Firebase Cloud Functions
├── .env.example         # Template for Firebase environment variables
└── package.json         # Root npm workspaces configuration
```

## Getting Started

### Prerequisites

- Node.js (v20+)
- npm (v10+)
- One of the preview targets below: a modern web browser (Chrome/Firefox), **Expo Go** on an Android/iOS phone, or Android Studio / Xcode for emulators.

### Install Dependencies

From the repository root:

```bash
npm install
```

## Viewing & Running During Development

All commands below are run from the repository root unless noted otherwise.

### Option 1: Browser Preview *(Fastest for UI, RTL & layout work)*

Run the Expo web dev server:

```bash
npm run web
```

Open the local URL printed in the terminal (usually `http://localhost:8081`) in Chrome or Firefox, then open DevTools and toggle Device Mode (**`Ctrl+Shift+M`** on Linux/Windows or **`Cmd+Shift+M`** on macOS) to preview at a mobile phone viewport (e.g., iPhone 14 or Pixel 7).

> **Note:** Browser preview is ideal for fast UI iteration, but native-only APIs (biometric lock, native date/time pickers, push notification tokens) should be tested on a physical device or emulator.

### Option 2: Physical Phone via Expo Go *(Recommended for Android & iOS)*

1. Install **Expo Go** on your Android or iOS device.
2. Make sure your phone and computer are on the same Wi-Fi network, then start Expo:

   ```bash
   npm run mobile
   ```

3. Scan the QR code with **Expo Go** (Android) or the **Camera** app (iOS).

If your Wi-Fi blocks local device connections, start Expo with tunnel mode:

```bash
cd apps/mobile && npx expo start --tunnel
```

### Option 3: Local Emulators / Simulators

- **Android Emulator (Linux / macOS / Windows):** Install Android Studio, create an Android Virtual Device (AVD), ensure Android SDK `platform-tools` and `emulator` are on your `PATH`, and run:

  ```bash
  npm run android
  ```

- **iOS Simulator (macOS only):** Requires Xcode on macOS:

  ```bash
  npm run ios
  ```

  *(On Linux/Ubuntu, preview iOS using Expo Go on a physical iPhone or EAS Cloud builds.)*

## Verification Commands

```bash
# Unit & lifecycle tests across all workspaces
npm test

# TypeScript type-checking across workspaces
npm run typecheck

# Build Firebase Cloud Functions
npm run build:functions

# Expo project health check
npm run doctor
```

See [TESTING.md](./TESTING.md) for the full automated test overview and two-device live Firebase E2E checklist.
