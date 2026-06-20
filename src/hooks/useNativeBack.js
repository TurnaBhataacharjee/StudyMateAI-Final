import { useEffect } from 'react';
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';

export function useNativeBack(onBack, isRoot = false) {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const handler = App.addListener('backButton', ({ canGoBack }) => {
      if (isRoot) {
        // Create a simple overlay dialog in the DOM
        showExitDialog();
      } else {
        onBack?.();
      }
    });

    return () => {
      handler.then(h => h.remove());
    };
  }, [onBack, isRoot]);
}

function showExitDialog() {
  // Remove any existing dialog
  const existing = document.getElementById('exit-dialog-overlay');
  if (existing) existing.remove();

  const overlay = document.createElement('div');
  overlay.id = 'exit-dialog-overlay';
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.6);
    z-index: 99999;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: sans-serif;
  `;

  overlay.innerHTML = `
    <div style="
      background: #fff;
      border-radius: 16px;
      padding: 28px 24px;
      width: 80%;
      max-width: 300px;
      text-align: center;
      box-shadow: 0 8px 32px rgba(0,0,0,0.3);
    ">
      <p style="margin: 0 0 8px; font-size: 17px; font-weight: 600; color: #1a1207;">Exit App</p>
      <p style="margin: 0 0 24px; font-size: 14px; color: #666;">Do you want to exit StudyMate AI?</p>
      <div style="display: flex; gap: 12px;">
        <button id="exit-no" style="
          flex: 1; padding: 12px; border: 1.5px solid #ddd;
          border-radius: 10px; background: #fff;
          font-size: 15px; font-weight: 500; color: #333; cursor: pointer;
        ">No</button>
        <button id="exit-yes" style="
          flex: 1; padding: 12px; border: none;
          border-radius: 10px; background: #1a1207;
          font-size: 15px; font-weight: 500; color: #fff; cursor: pointer;
        ">Yes, Exit</button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById('exit-no').onclick = () => overlay.remove();
  document.getElementById('exit-yes').onclick = () => {
    overlay.remove();
    App.exitApp();
  };
}