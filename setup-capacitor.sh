#!/bin/bash
# ============================================================
#  StudyMate AI — Capacitor Setup Script
#  Run this ONCE from your project root after Phase 1 setup
# ============================================================

set -e  # Exit on any error

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   StudyMate AI — Capacitor Setup     ║"
echo "╚══════════════════════════════════════╝"
echo ""

# 1. Install dependencies
echo "▶ Installing dependencies..."
npm install

# 2. Build the web app first (Capacitor needs dist/ to exist)
echo "▶ Building web app..."
npm run build

# 3. Initialize Capacitor (skips if already initialized)
if [ ! -f "capacitor.config.json" ]; then
  echo "▶ Initializing Capacitor..."
  npx cap init "StudyMate AI" "com.studymate.ai" --web-dir dist
else
  echo "▶ Capacitor already initialized ✓"
fi

# 4. Add Android platform
if [ ! -d "android" ]; then
  echo "▶ Adding Android platform..."
  npx cap add android
else
  echo "▶ Android platform already exists ✓"
fi

# 5. Add iOS platform (only on macOS)
if [[ "$OSTYPE" == "darwin"* ]]; then
  if [ ! -d "ios" ]; then
    echo "▶ Adding iOS platform..."
    npx cap add ios
  else
    echo "▶ iOS platform already exists ✓"
  fi
else
  echo "▶ Skipping iOS (macOS + Xcode required)"
fi

# 6. Sync web assets to native projects
echo "▶ Syncing assets to native projects..."
npx cap sync

echo ""
echo "╔══════════════════════════════════════╗"
echo "║           Setup Complete! 🎉          ║"
echo "╚══════════════════════════════════════╝"
echo ""
echo "Next steps:"
echo "  Android →  npm run cap:android   (opens Android Studio)"
echo "  iOS     →  npm run cap:ios       (opens Xcode, macOS only)"
echo "  Web     →  npm run dev"
echo ""
echo "After every code change:"
echo "  npm run cap:sync"
echo ""
