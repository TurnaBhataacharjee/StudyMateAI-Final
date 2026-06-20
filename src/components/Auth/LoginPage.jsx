import React, { useState } from 'react';
import { BookOpen, Mail, Lock, Eye, EyeOff, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
//import { login, loginWithGoogle, loginWithGithub } from '../../utils/auth';
import { login, loginWithGoogle, loginWithGithub, resetPassword } from '../../utils/auth';
import { useApp } from '../../context/AppContext';
import './Auth.css';

function friendlyError(msg = '') {
  if (msg.includes('user-not-found') || msg.includes('invalid-credential')) return 'No account found with this email or password.';
  if (msg.includes('wrong-password')) return 'Incorrect password. Please try again.';
  if (msg.includes('too-many-requests')) return 'Too many attempts. Please wait a moment and try again.';
  if (msg.includes('network-request-failed')) return 'No internet connection. Please check your network.';
  if (msg.includes('invalid-email')) return 'Please enter a valid email address.';
  if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) return '';
  if (msg.includes('account-exists-with-different-credential')) return 'An account already exists with this email using a different sign-in method.';
  if (msg.includes('Firebase') && msg.includes('not initialized')) return 'Firebase not configured. Please paste your Firebase config in src/utils/firebase.js';
  return msg;
}

export default function LoginPage()
{
  const navigate = useNavigate();
  const { dispatch } = useApp();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState(''); // 'google' | 'github' | ''
  const [error, setError] = useState('');
  const [resetEmail, setResetEmail] = useState('');
const [resetSent, setResetSent] = useState(false);
const [showReset, setShowReset] = useState(false);

const handleReset = async () => {
  if (!resetEmail) return;
  try {
    await resetPassword(resetEmail);
    setResetSent(true);
  } catch (e) {
    alert('Error: ' + e.message);
  }
};

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(form);
    } catch (err) {
      setError(friendlyError(err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleSocial = async (provider) => {
    setError('');
    setSocialLoading(provider);
    try {
      if (provider === 'google') await loginWithGoogle();
      else if (provider === 'github') await loginWithGithub();
    } catch (err) {
      const msg = friendlyError(err.message);
      if (msg) setError(msg);
    } finally {
      setSocialLoading('');
    }
  };

  const features = [
    'Upload & organize your PDF library',
    'AI explanations on any text or figure',
    'Highlights, notes & bookmarks synced to cloud',
  ];

  return (
    <div className="auth-page">

      {/* ── Left / Hero ── */}
      <div className="auth-left">
        <div className="auth-glow" aria-hidden="true" />

        <div className="auth-brand">
          <BookOpen size={36} strokeWidth={1.5} />
          <span>StudyMate AI</span>
        </div>

        <div className="auth-headline">
          <h1>Your AI-powered<br />study companion</h1>
          <p>Read smarter. Learn faster. Understand deeper.</p>
        </div>

        <div className="auth-features">
          {features.map(f => (
            <div key={f} className="auth-feature-item">
              <div className="feature-badge">
                <Sparkles size={13} />
              </div>
              <span>{f}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Right / Form ── */}
      <div className="auth-right">
        <div className="auth-card fade-in">

          <div className="auth-card-header">
            <h2>Welcome back</h2>
            <p>Sign in to your StudyMate account</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          {/* Social buttons — shown at top for web, also at bottom for mobile via CSS */}
          <div className="auth-social auth-social-top">
            <button
              type="button"
              className="social-btn"
              onClick={() => handleSocial('google')}
              disabled={!!socialLoading || loading}
            >
              {socialLoading === 'google' ? (
                <span className="spinner" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 48 48" fill="none">
                  <path d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.2 6.5 29.4 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20c11 0 20-9 20-20 0-1.2-.1-2.5-.4-3.5z" fill="#FFC107"/>
                  <path d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13 24 13c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34.2 6.5 29.4 4 24 4 16.3 4 9.6 8.3 6.3 14.7z" fill="#FF3D00"/>
                  <path d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.3 35.3 26.8 36 24 36c-5.2 0-9.6-3.5-11.2-8.2L6.1 33c3.2 6.5 10 11 17.9 11z" fill="#4CAF50"/>
                  <path d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.4l6.2 5.2C40.9 36.2 44 30.6 44 24c0-1.2-.1-2.5-.4-3.5z" fill="#1976D2"/>
                </svg>
              )}
              Continue with Google
            </button>
            <button
              type="button"
              className="social-btn"
              onClick={() => handleSocial('github')}
              disabled={!!socialLoading || loading}
            >
              {socialLoading === 'github' ? (
                <span className="spinner" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.2 11.38.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.34-1.76-1.34-1.76-1.09-.74.08-.73.08-.73 1.21.09 1.84 1.24 1.84 1.24 1.07 1.84 2.81 1.31 3.5 1 .11-.78.42-1.31.76-1.61-2.67-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 3-.4c1.02 0 2.04.13 3 .4 2.28-1.55 3.29-1.23 3.29-1.23.66 1.66.25 2.88.12 3.18.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.63-5.48 5.92.43.37.81 1.1.81 2.22v3.29c0 .32.22.7.83.58C20.57 21.8 24 17.3 24 12c0-6.63-5.37-12-12-12z"/>
                </svg>
              )}
              Continue with GitHub
            </button>
          </div>

          <div className="auth-divider">
            <span className="auth-divider-line" />
            <span className="auth-divider-text">or sign in with email</span>
            <span className="auth-divider-line" />
          </div>

          <form onSubmit={submit} className="auth-form">

            <div className="form-group">
              <label>Email address</label>
              <div className="input-wrap">
                <Mail size={16} className="input-icon" />
                <input type="email" name="email" placeholder="you@example.com"
                  value={form.email} onChange={handle} required autoComplete="email" />
              </div>
            </div>

            <div className="form-group">
              <div className="label-row">
                <label>Password</label>
                <button type="button" className="forgot-link" onClick={() => setShowReset(true)}>Forgot password?</button>
              </div>
              <div className="input-wrap">
                <Lock size={16} className="input-icon" />
                <input type={showPw ? 'text' : 'password'} name="password"
                  placeholder="Your password" value={form.password} onChange={handle}
                  required autoComplete="current-password" />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(v => !v)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-amber auth-submit" disabled={loading || !!socialLoading}>
              {loading ? <span className="spinner" /> : 'Sign In'}
            </button>
            
{showReset && (
  <div style={{
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
    zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center'
  }}>
    <div style={{
      background: '#1a1207', borderRadius: 16, padding: 28,
      width: '85%', maxWidth: 320, textAlign: 'center'
    }}>
      <p style={{ color: '#faf6ef', fontSize: 17, fontWeight: 600, marginBottom: 8 }}>Reset Password</p>
      {resetSent ? (
        <>
          <p style={{ color: '#c8a96e', fontSize: 14 }}>✓ Reset email sent! Check your inbox.</p>
          <button onClick={() => { setShowReset(false); setResetSent(false); }}
            style={{ marginTop: 16, padding: '10px 24px', background: '#c8a96e', border: 'none', borderRadius: 8, color: '#1a1207', fontWeight: 600, cursor: 'pointer' }}>
            Close
          </button>
        </>
      ) : (
        <>
          
          <p style={{ color: 'rgba(250,246,239,0.6)', fontSize: 13, marginBottom: 16 }}>Enter your email to receive a reset link. If you don't see it, check your spam folder.</p>
          <input
            type="email"
            placeholder="your@email.com"
            value={resetEmail}
            onChange={e => setResetEmail(e.target.value)}
            style={{ width: '100%', padding: '10px 14px', borderRadius: 8, border: '1px solid rgba(250,246,239,0.2)', background: 'rgba(250,246,239,0.08)', color: '#faf6ef', fontSize: 14, boxSizing: 'border-box' }}
          />
          <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
            <button onClick={() => setShowReset(false)}
              style={{ flex: 1, padding: 10, borderRadius: 8, border: '1px solid rgba(250,246,239,0.2)', background: 'transparent', color: '#faf6ef', cursor: 'pointer' }}>
              Cancel
            </button>
            <button onClick={handleReset}
              style={{ flex: 1, padding: 10, borderRadius: 8, border: 'none', background: '#c8a96e', color: '#1a1207', fontWeight: 600, cursor: 'pointer' }}>
              Send Link
            </button>
          </div>
        </>
      )}
    </div>
  </div>
)}
          </form>

          <p className="auth-switch">
            Don't have an account?{' '}
            <button onClick={() => navigate('/register')}>Create one</button>
          </p>

        </div>
      </div>
    </div>
  );
}
