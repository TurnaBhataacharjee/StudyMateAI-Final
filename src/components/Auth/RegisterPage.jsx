import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Mail, Lock, User, Eye, EyeOff } from 'lucide-react';
import { register, loginWithGoogle, loginWithGithub } from '../../utils/auth';
import './Auth.css';

function friendlyError(msg = '') {
  if (msg.includes('email-already-in-use')) return 'An account with this email already exists.';
  if (msg.includes('weak-password')) return 'Password must be at least 6 characters.';
  if (msg.includes('invalid-email')) return 'Please enter a valid email address.';
  if (msg.includes('network-request-failed')) return 'No internet connection. Please check your network.';
  if (msg.includes('popup-closed-by-user') || msg.includes('cancelled-popup-request')) return '';
  if (msg.includes('account-exists-with-different-credential')) return 'An account already exists with this email using a different sign-in method.';
  if (msg.includes('Firebase') && msg.includes('not initialized')) return 'Firebase not configured. Please paste your Firebase config in src/utils/firebase.js';
  return msg;
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState('');
  const [error, setError] = useState('');

  const handle = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }
    setLoading(true);
    try {
      await register(form);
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

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-brand">
          <BookOpen size={36} strokeWidth={1.5} />
          <span>StudyMate AI</span>
        </div>
        <div className="auth-headline">
          <h1>Start your<br />learning journey</h1>
          <p>Join thousands of students studying smarter with AI.</p>
        </div>
        <div className="auth-illustration">
          <div className="book-stack">
            <div className="book book-1" />
            <div className="book book-2" />
            <div className="book book-3" />
          </div>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card fade-in">
          <div className="auth-card-header">
            <h2>Create account</h2>
            <p>Free forever. Synced to cloud.</p>
          </div>

          {error && <div className="auth-error">{error}</div>}

          {/* Social sign-up buttons */}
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
              Sign up with Google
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
              Sign up with GitHub
            </button>
          </div>

          <div className="auth-divider">
            <span className="auth-divider-line" />
            <span className="auth-divider-text">or create with email</span>
            <span className="auth-divider-line" />
          </div>

          <form onSubmit={submit} className="auth-form">
            <div className="form-group">
              <label>Full name</label>
              <div className="input-wrap">
                <User size={16} className="input-icon" />
                <input type="text" name="name" placeholder="Your name"
                  value={form.name} onChange={handle} required />
              </div>
            </div>

            <div className="form-group">
              <label>Email address</label>
              <div className="input-wrap">
                <Mail size={16} className="input-icon" />
                <input type="email" name="email" placeholder="you@example.com"
                  value={form.email} onChange={handle} required />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-wrap">
                <Lock size={16} className="input-icon" />
                <input type={showPw ? 'text' : 'password'} name="password"
                  placeholder="Min. 6 characters" value={form.password}
                  onChange={handle} required />
                <button type="button" className="pw-toggle" onClick={() => setShowPw(v => !v)}>
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="form-group">
              <label>Confirm password</label>
              <div className="input-wrap">
                <Lock size={16} className="input-icon" />
                <input type={showPw ? 'text' : 'password'} name="confirm"
                  placeholder="Repeat password" value={form.confirm} onChange={handle} required />
              </div>
            </div>

            <button type="submit" className="btn-amber auth-submit" disabled={loading || !!socialLoading}>
              {loading ? <span className="spinner" /> : 'Create Account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <button onClick={() => navigate('/login')}>Sign in</button>
          </p>
        </div>
      </div>
    </div>
  );
}
