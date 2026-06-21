// Auth service — Firebase Authentication
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithCredential,
  GoogleAuthProvider,
  signOut,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { Capacitor } from '@capacitor/core';
import { auth, db, googleProvider, githubProvider } from './firebase';

// Initialize once at top level
let googleAuthInitialized = false;

// Register new user (email/password)
export async function register({ name, email, password }) {
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');

  const cred = await createUserWithEmailAndPassword(auth, email, password);

  await setDoc(doc(db, 'users', cred.user.uid), {
    name,
    email,
    createdAt: serverTimestamp(),
  });

  try {
    await updateProfile(cred.user, { displayName: name });
  } catch (_) { /* ignore */ }

  return { id: cred.user.uid, name, email };
}

// Login existing user (email/password)
export async function login({ email, password }) {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return { id: cred.user.uid, email: cred.user.email };
}

// Sign in with Google
export async function loginWithGoogle() {
  if (Capacitor.isNativePlatform()) {
    // Native Android — use Capacitor Google Auth plugin (no WebView)
    const { GoogleAuth } = await import('@codetrix-studio/capacitor-google-auth');

    if (!googleAuthInitialized) {
      await GoogleAuth.initialize({
        clientId: '236027948915-t39tsn10d0el7e3k2nv5itlkltkda578.apps.googleusercontent.com',
        scopes: ['profile', 'email'],
        grantOfflineAccess: true,
        forceCodeForRefreshToken: true,
      });
      googleAuthInitialized = true;
    }

    // Sign out first to always show account picker
    try { await GoogleAuth.signOut(); } catch (_) {}

    const googleUser = await GoogleAuth.signIn();
    const credential = GoogleAuthProvider.credential(googleUser.authentication.idToken);
    const cred = await signInWithCredential(auth, credential);
    await _ensureUserDoc(cred.user);
    return { id: cred.user.uid, email: cred.user.email };
  } else {
    // Web — use popup as before
    const cred = await signInWithPopup(auth, googleProvider);
    await _ensureUserDoc(cred.user);
    return { id: cred.user.uid, email: cred.user.email };
  }
}

// Sign in with GitHub (popup — web only)
export async function loginWithGithub() {
  const cred = await signInWithPopup(auth, githubProvider);
  await _ensureUserDoc(cred.user);
  return { id: cred.user.uid, email: cred.user.email };
}

// Create Firestore user doc on first OAuth sign-in (skip if already exists)
async function _ensureUserDoc(firebaseUser) {
  const ref = doc(db, 'users', firebaseUser.uid);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    const name =
      firebaseUser.displayName ||
      (firebaseUser.email ? firebaseUser.email.split('@')[0] : 'User');
    await setDoc(ref, {
      name,
      email: firebaseUser.email || '',
      createdAt: serverTimestamp(),
    });
  }
}

// Logout
export async function logout() {
  await signOut(auth);
}

// Get initials for avatar
export function getInitials(name = '') {
  if (!name) return '?';
  return name
    .trim()
    .split(/\s+/)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export async function resetPassword(email) {
  const { sendPasswordResetEmail } = await import('firebase/auth');
  await sendPasswordResetEmail(auth, email);
}