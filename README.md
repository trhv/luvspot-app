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
- Expo Go app (or Android Studio / Xcode for emulators)

### Install Dependencies

From the repository root:

```bash
npm install
```

### Run the Mobile App (`apps/mobile`)

Start the Expo development server from the repository root:

```bash
npm run mobile
```

Or target a specific platform:

```bash
npm run android
npm run ios
npm run web
```

### Verification Commands

```bash
# TypeScript type-checking across workspaces
npm run typecheck

# Expo project health check
npm run doctor
```
