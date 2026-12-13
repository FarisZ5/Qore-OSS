import React, { useState, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AlertCircle, CheckCircle2, ArrowRight } from 'lucide-react';
import { ROUTES } from '../config/routes';
import { AuthLayout } from '../components/auth/AuthLayout';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const { error } = await resetPassword(email);
      if (error) {
        setError(formatAuthError(error.message));
      } else {
        setSuccess('If an account exists for this email, password reset instructions have been sent.');
      }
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
        <h2 className="qore-auth__title">RESET YOUR PASSWORD.</h2>
        <p className="qore-auth__subtitle">
          Enter your email and we'll send password reset instructions if an account exists.
        </p>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="qore-auth__form">
        {error && (
          <div className="qore-auth__error" role="alert">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="qore-auth__success" aria-live="polite">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-acid" />
            <div>
              <strong style={{ color: '#D5F602', display: 'block', marginBottom: '0.2rem' }}>CHECK YOUR EMAIL</strong>
              <span>{success}</span>
            </div>
          </div>
        )}

        <div className="qore-auth__fields">
          <div className="qore-auth__field">
            <label className="qore-auth__label" htmlFor="email">Email</label>
            <div className="qore-auth__input-wrap">
              <input
                className="qore-auth__input"
                id="email"
                name="email"
                placeholder="you@example.com"
                required
                type="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={success !== '' || loading}
                autoComplete="email"
              />
            </div>
          </div>
        </div>

        <button
          disabled={loading || success !== ''}
          className="qore-auth__submit"
          type="submit"
        >
          {loading ? (
            <span>Sending instructions…</span>
          ) : (
            <>
              <span>Send Reset Instructions</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </>
          )}
        </button>

        <p className="qore-auth__legal-notice" style={{ textDecoration: 'none' }}>
          Remembered your password?{' '}
          <a href={ROUTES.LOGIN} onClick={(e) => { e.preventDefault(); navigate(ROUTES.LOGIN); }}>
            Back to Log In
          </a>
        </p>
      </form>
    </AuthLayout>
  );
}

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('email')) {
    return 'Please enter a valid email address.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'Password reset instructions could not be requested. Please try again.';
}
