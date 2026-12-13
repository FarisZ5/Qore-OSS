import React, { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../config/routes';
import { AuthLayout } from '../components/auth/AuthLayout';

export default function UpdatePasswordPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (newPassword.length < 12) {
      setError('Your password must be at least 12 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });

      if (error) {
        setError(formatAuthError(error.message));
        return;
      }

      setSuccess('PASSWORD UPDATED. Your password has been updated successfully. Continuing to QORE...');
      window.setTimeout(() => {
        navigate(ROUTES.DASHBOARD, { replace: true });
      }, 900);
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      {/* Title Block */}
      <div className="qore-auth__title-block">
        <h2 className="qore-auth__title">CREATE A NEW PASSWORD.</h2>
        <p className="qore-auth__subtitle">
          Choose a secure password for your QORE account.
        </p>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="qore-auth__form">
        {/* Invalid or Expired Session Warning (only after auth initialization completes) */}
        {!authLoading && !user && (
          <div className="qore-auth__error" role="alert">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <div>
              <strong style={{ color: '#F87171', display: 'block', marginBottom: '0.2rem' }}>
                THIS RESET LINK IS NO LONGER VALID
              </strong>
              <span>This password recovery link has expired or has already been used. Please request a new link.</span>
            </div>
          </div>
        )}

        {error && (
          <div className="qore-auth__error" role="alert">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="qore-auth__success" aria-live="polite">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-acid" />
            <span>{success}</span>
          </div>
        )}

        <div className="qore-auth__fields">
          {/* New Password Input */}
          <div className="qore-auth__field">
            <label className="qore-auth__label" htmlFor="newPassword">New Password</label>
            <div className="qore-auth__input-wrap">
              <input
                className="qore-auth__input qore-auth__input--has-action"
                id="newPassword"
                name="newPassword"
                placeholder="Enter new password"
                required
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={loading || success !== '' || (!authLoading && !user)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="qore-auth__password-toggle"
                onClick={() => setShowNewPassword(!showNewPassword)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input */}
          <div className="qore-auth__field">
            <label className="qore-auth__label" htmlFor="confirmPassword">Confirm New Password</label>
            <div className="qore-auth__input-wrap">
              <input
                className="qore-auth__input qore-auth__input--has-action"
                id="confirmPassword"
                name="confirmPassword"
                placeholder="Confirm new password"
                required
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading || success !== '' || (!authLoading && !user)}
                autoComplete="new-password"
              />
              <button
                type="button"
                className="qore-auth__password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'}
              >
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
        </div>

        {!authLoading && !user && (
          <p className="qore-auth__legal-notice" style={{ textDecoration: 'none', textAlign: 'left' }}>
            <a href="/forgot-password" onClick={(e) => { e.preventDefault(); navigate('/forgot-password'); }}>
              Request a New Link
            </a>
          </p>
        )}

        <button
          disabled={loading || authLoading || success !== '' || (!authLoading && !user)}
          className="qore-auth__submit"
          type="submit"
        >
          {loading ? (
            <span>Updating password…</span>
          ) : (
            <>
              <span>Update Password</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </>
          )}
        </button>
      </form>
    </AuthLayout>
  );
}

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('same password') || lower.includes('different from the old password')) {
    return 'Choose a new password that is different from your current password.';
  }
  if (lower.includes('password') && lower.includes('at least')) {
    return 'Your password must be at least 12 characters long.';
  }
  if (lower.includes('session') || lower.includes('jwt') || lower.includes('expired')) {
    return 'This reset session has expired. Request a new password reset email.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'The password could not be updated. Please request a new reset link and try again.';
}
