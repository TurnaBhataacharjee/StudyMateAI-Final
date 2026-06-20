// src/hooks/useSafeArea.js
// Reads Capacitor safe-area insets so your UI never hides behind
// the iPhone notch, Android status bar, or home indicator

import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';

const DEFAULT_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };

export function useSafeArea() {
  const [insets, setInsets] = useState(DEFAULT_INSETS);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // CSS env() variables are the most reliable cross-platform approach
    // They are set automatically by Capacitor when viewport-fit=cover is set
    const style = getComputedStyle(document.documentElement);

    const read = (varName) => {
      const val = style.getPropertyValue(varName).trim();
      return val ? parseInt(val, 10) : 0;
    };

    setInsets({
      top:    read('--sat') || read('env(safe-area-inset-top)') || 0,
      bottom: read('--sab') || read('env(safe-area-inset-bottom)') || 0,
      left:   read('--sal') || read('env(safe-area-inset-left)') || 0,
      right:  read('--sar') || read('env(safe-area-inset-right)') || 0,
    });
  }, []);

  return insets;
}
