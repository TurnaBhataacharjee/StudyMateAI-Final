# Phase 2 — Capacitor Mobile Setup Guide

## Prerequisites

| Tool | Required For | Download |
|---|---|---|
| Node.js 18+ | Everything | nodejs.org |
| Android Studio | Android | developer.android.com/studio |
| Java JDK 17 | Android | adoptium.net |
| Xcode 15+ | iOS (Mac only) | App Store |

---

## Step 1 — Run the setup script

```bash
# From your project root:
chmod +x setup-capacitor.sh
./setup-capacitor.sh
```

This will:
- Install all dependencies
- Build the web app → `dist/`
- Add Android and iOS platforms
- Sync assets to native projects

---

## Step 2 — Copy the new files into your project

Place each file at the path shown:

```
src/
├── main.jsx                        ← replace existing
├── hooks/
│   ├── useMobileFilePicker.js      ← new
│   ├── useNativeBack.js            ← new
│   └── useSafeArea.js              ← new
└── utils/
    └── capacitorInit.js            ← new

android/app/src/main/res/xml/
    network_security_config.xml     ← new (after cap add android)
```

Add the safe-area patch to the **top** of `src/styles/globals.css`
(copy from `globals-safe-area-patch.css`).

---

## Step 3 — Android Studio setup

```bash
npm run cap:android
```

In Android Studio:
1. Wait for Gradle sync to finish (2–5 min first time)
2. **Tools → SDK Manager** → install Android 14 (API 34)
3. **Tools → AVD Manager** → create a Pixel 7 emulator
4. Press ▶ Run to launch on emulator or real device

### Run on a real Android phone
1. On your phone: **Settings → About → tap Build Number 7 times**
2. **Settings → Developer Options → enable USB Debugging**
3. Connect USB → trust the computer on your phone
4. Android Studio will detect it — select it from the device dropdown

---

## Step 4 — iOS setup (Mac only)

```bash
npm run cap:ios
```

In Xcode:
1. Select your team under **Signing & Capabilities**
2. Change Bundle ID if needed: `com.studymate.ai`
3. Press ▶ to run on simulator or real iPhone

---

## Step 5 — Daily workflow

Every time you change React code:
```bash
npm run cap:sync
```
Then press **Run** in Android Studio / Xcode. That's it.

---

## Step 6 — Optional native plugins

Install these to unlock extra native features:

```bash
# Native file picker (PDF upload on Android/iOS)
npm install @capawesome/capacitor-file-picker
npx cap sync

# Toast messages (used by useNativeBack double-tap guard)
npm install @capacitor/toast
npx cap sync
```

---

## How to use the new hooks

### Native back button (Android)
```jsx
import { useNativeBack } from '../hooks/useNativeBack';
import { useNavigate } from 'react-router-dom';

function LibraryPage() {
  const navigate = useNavigate();
  useNativeBack(() => navigate(-1), true); // true = root page (double-tap to exit)
  // ...
}
```

### Native PDF file picker
```jsx
import { useMobileFilePicker } from '../hooks/useMobileFilePicker';

function UploadButton() {
  const { pickFile, picking } = useMobileFilePicker();

  return (
    <button
      disabled={picking}
      onClick={() => pickFile(({ file, name }) => {
        console.log('Got PDF:', name);
        // pass file to your upload handler
      })}
    >
      {picking ? 'Picking…' : 'Upload PDF'}
    </button>
  );
}
```

### Haptic feedback
```jsx
import { hapticLight, hapticSuccess } from '../utils/capacitorInit';

// On button tap
<button onClick={() => { hapticLight(); doSomething(); }}>
  Tap me
</button>

// On quiz answer correct
hapticSuccess();
```

---

## Build for release (publish to stores)

### Android APK / AAB
```bash
npm run build
npx cap sync
# Then in Android Studio: Build → Generate Signed Bundle/APK
```

### iOS IPA
```bash
npm run build
npx cap sync
# Then in Xcode: Product → Archive → Distribute App
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `Gradle sync failed` | File → Invalidate Caches → Restart |
| `SDK not found` | Android Studio → SDK Manager → install API 34 |
| `White screen on device` | Run `npm run cap:sync` again |
| `Firebase auth fails on Android` | Add SHA-1 fingerprint in Firebase Console |
| `Network error on Android` | Check `network_security_config.xml` is in place |
| `iOS build fails - no team` | Xcode → Signing & Capabilities → select your Apple ID |
