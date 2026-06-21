// src/utils/capacitorInit.js
// Call this once at app startup (in main.jsx) to initialize native plugins

import { Capacitor } from '@capacitor/core';

export async function initCapacitor() {
  if (!Capacitor.isNativePlatform()) return;

  // ── Status Bar ──────────────────────────────────────────────────────────────
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    if (Capacitor.getPlatform() === 'android') {
      await StatusBar.setBackgroundColor({ color: '#1a1207' });
    }
  } catch (e) {
    console.warn('StatusBar plugin not available:', e.message);
  }

  // ── Splash Screen ───────────────────────────────────────────────────────────
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    // Hide the splash screen after React has rendered
    await SplashScreen.hide({ fadeOutDuration: 300 });
  } catch (e) {
    console.warn('SplashScreen plugin not available:', e.message);
  }

  // ── Haptics (pre-load for faster first use) ─────────────────────────────────
  try {
    await import('@capacitor/haptics');
  } catch {
    // Optional — ignore if not installed
  }
}

// ── Haptic feedback helpers ───────────────────────────────────────────────────
export async function hapticLight() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch { /* silent */ }
}

export async function hapticMedium() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    await Haptics.impact({ style: ImpactStyle.Medium });
  } catch { /* silent */ }
}

export async function hapticSuccess() {
  if (!Capacitor.isNativePlatform()) return;
  try {
    const { Haptics, NotificationType } = await import('@capacitor/haptics');
    await Haptics.notification({ type: NotificationType.Success });
  } catch { /* silent */ }
}
