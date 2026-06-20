// src/hooks/useMobileFilePicker.js
// Native PDF file picker for Android & iOS via Capacitor Filesystem
// Falls back to standard browser <input> on web

import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';

/**
 * useMobileFilePicker
 *
 * Returns { pickFile, isNative } where:
 *   pickFile(onFilePicked) — opens native file picker
 *   onFilePicked({ file, name, size }) — called with a File object
 */
export function useMobileFilePicker() {
  const [picking, setPicking] = useState(false);
  const isNative = Capacitor.isNativePlatform();

  const pickFile = async (onFilePicked) => {
    if (picking) return;
    setPicking(true);

    try {
      if (isNative) {
        await pickNative(onFilePicked);
      } else {
        await pickWeb(onFilePicked);
      }
    } catch (err) {
      if (!err.message?.includes('cancelled')) {
        console.error('File picker error:', err);
      }
    } finally {
      setPicking(false);
    }
  };

  return { pickFile, picking, isNative };
}

// ─── Native picker (Android / iOS) ───────────────────────────────────────────
async function pickNative(onFilePicked) {
  // Use the FilePicker plugin if available, otherwise fall back to input
  // Install: npm install @capawesome/capacitor-file-picker
  try {
    const { FilePicker } = await import('@capawesome/capacitor-file-picker');
    const result = await FilePicker.pickFiles({
      types: ['application/pdf'],
      multiple: false,
      readData: true,
    });

    if (!result.files?.length) return;

    const picked = result.files[0];
    // Convert base64 data to a File object
    const binary = atob(picked.data);
    const bytes  = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const file = new File([bytes], picked.name, { type: 'application/pdf' });
    onFilePicked({ file, name: picked.name, size: picked.size });

  } catch (importErr) {
    // FilePicker plugin not installed — fall back to web input
    console.warn('FilePicker plugin not found, using web fallback');
    await pickWeb(onFilePicked);
  }
}

// ─── Web picker (browser <input>) ────────────────────────────────────────────
function pickWeb(onFilePicked) {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type   = 'file';
    input.accept = 'application/pdf';

    input.onchange = (e) => {
      const file = e.target.files?.[0];
      if (file) {
        onFilePicked({ file, name: file.name, size: file.size });
      }
      resolve();
    };

    input.oncancel = () => resolve();
    input.click();
  });
}
