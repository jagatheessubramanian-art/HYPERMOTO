import React, { useState } from 'react';
import { X, User, Mail, Lock, ShieldCheck, ArrowRight, UserPlus, LogIn } from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  updateProfile
} from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';

export function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [activeTab, setActiveTab] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      let userCredential;
      if (activeTab === 'register') {
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: username });
        await setDoc(doc(db, 'customers', userCredential.user.uid), {
          uid: userCredential.user.uid,
          username,
          email,
          createdAt: serverTimestamp()
        });
      } else {
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      }

      const fbUser = userCredential.user;
      const userObj = {
        id: fbUser.uid,
        uid: fbUser.uid,
        username: fbUser.displayName || username || fbUser.email.split('@')[0],
        email: fbUser.email
      };

      localStorage.setItem('hypermoto_user', JSON.stringify(userObj));

      onAuthSuccess(userObj);
      onClose();
    } catch (err) {
      const code = err?.code || '';
      const messages = {
        'auth/configuration-not-found':
          'Firebase Authentication is not enabled for this project yet. Open Firebase Console (hypermoto-3d) → Authentication → Get started → enable Email/Password sign-in.',
        'auth/operation-not-allowed':
          'Email/Password sign-in is disabled in Firebase Console. Enable it under Authentication → Sign-in method.',
        'auth/email-already-in-use':
          'An account with this email already exists. Try signing in instead.',
        'auth/weak-password':
          'Password is too weak. Please use at least 6 characters.',
        'auth/invalid-email':
          'Please enter a valid email address.',
        'auth/invalid-credential':
          'Invalid email or password. Please check your credentials and try again.'
      };
      setErrorMsg(messages[code] || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const fbUser = userCredential.user;
      const displayName = fbUser.displayName || fbUser.email?.split('@')[0] || 'Rider';

      await setDoc(
        doc(db, 'customers', fbUser.uid),
        {
          uid: fbUser.uid,
          username: displayName,
          email: fbUser.email,
          photoURL: fbUser.photoURL || null,
          provider: 'google',
          lastLoginAt: serverTimestamp()
        },
        { merge: true }
      );

      const userObj = {
        id: fbUser.uid,
        uid: fbUser.uid,
        username: displayName,
        email: fbUser.email,
        photoURL: fbUser.photoURL || null
      };

      localStorage.setItem('hypermoto_user', JSON.stringify(userObj));
      onAuthSuccess(userObj);
      onClose();
    } catch (err) {
      const code = err?.code || '';
      const messages = {
        'auth/popup-closed-by-user': 'Google sign-in popup was closed before completing login.',
        'auth/configuration-not-found':
          'Firebase Authentication is not enabled yet. Open Firebase Console (hypermoto-3d) → Authentication → Get started → enable Google sign-in.',
        'auth/operation-not-allowed':
          'Google sign-in is disabled in Firebase Console. Enable it under Authentication → Sign-in method → Google.',
        'auth/unauthorized-domain':
          'This domain is not authorized for Google sign-in. Add it under Firebase Console → Authentication → Settings → Authorized domains.'
      };
      setErrorMsg(messages[code] || err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container medium" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="flex-row">
            <User className="neon-icon" size={24} />
            <h3>{activeTab === 'login' ? 'ACCOUNT LOGIN' : 'CREATE RIDER PROFILE'}</h3>
          </div>
          <button className="btn-close" onClick={onClose} aria-label="Close auth modal">
            <X size={20} />
          </button>
        </div>

        <div className="admin-toolbar">
          <div className="admin-tabs">
            <button
              className={`admin-tab-btn ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => { setActiveTab('login'); setErrorMsg(''); }}
            >
              <LogIn size={16} /> Sign In
            </button>
            <button
              className={`admin-tab-btn ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => { setActiveTab('register'); setErrorMsg(''); }}
            >
              <UserPlus size={16} /> Register Account
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="booking-form">
          {errorMsg && (
            <div className="toast-success" style={{ backgroundColor: 'rgba(255, 45, 85, 0.15)', borderColor: 'rgba(255, 45, 85, 0.4)', color: 'var(--accent-red)' }}>
              ❌ {errorMsg}
            </div>
          )}

          {activeTab === 'register' && (
            <div className="form-group">
              <label><User size={14} /> Rider Username</label>
              <input
                type="text"
                placeholder="e.g. ApexRider99"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label><Mail size={14} /> Email Address</label>
            <input
              type="email"
              placeholder="rider@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label><Lock size={14} /> Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-action primary width-full" disabled={isSubmitting} style={{ marginTop: '10px' }}>
            {isSubmitting ? 'Authenticating...' : (
              activeTab === 'login' ? <><LogIn size={16} /> Login to HyperMoto</> : <><UserPlus size={16} /> Create Rider Profile</>
            )}
          </button>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              margin: '12px 0 4px',
              color: '#94a3b8',
              fontSize: '12px',
              letterSpacing: '0.08em'
            }}
          >
            <span style={{ flex: 1, height: '1px', background: 'rgba(148, 163, 184, 0.2)' }} />
            <span>OR</span>
            <span style={{ flex: 1, height: '1px', background: 'rgba(148, 163, 184, 0.2)' }} />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            className="btn-action secondary width-full"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              padding: '12px 16px',
              background: '#ffffff',
              color: '#0f172a',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              fontWeight: 600,
              cursor: isSubmitting ? 'not-allowed' : 'pointer'
            }}
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
              <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
              <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
              <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
            </svg>
            <span>Continue with Google</span>
          </button>
        </form>
      </div>
    </div>
  );
}
