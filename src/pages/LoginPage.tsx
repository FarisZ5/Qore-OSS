import React, { useState, FormEvent, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { AlertCircle, CheckCircle2, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { trackEvent } from '../lib/analytics';
import { ROUTES } from '../config/routes';
import { AuthLayout } from '../components/auth/AuthLayout';

function readBillingIntent() {
  try {
    const value = JSON.parse(window.sessionStorage.getItem('qore_billing_intent') ?? 'null');
    return value?.plan ? (value as { plan: string; interval: 'monthly' | 'annual' }) : null;
  } catch {
    return null;
  }
}

function safeReturnTo(value: unknown) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')
    ? value
    : null;
}

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signUp, signInWithOAuth, user, loading: authLoading } = useAuth();

  const billingIntent = location.state?.plan
    ? { plan: location.state.plan, interval: location.state.interval ?? 'monthly' }
    : readBillingIntent();
  const returnTo = safeReturnTo(location.state?.returnTo)
    ?? safeReturnTo(window.sessionStorage.getItem('qore_auth_return_to'));
  const intendedPath = returnTo ?? (billingIntent ? '/dashboard/subscription' : '/dashboard');

  useEffect(() => {
    if (location.state?.plan) {
      window.sessionStorage.setItem('qore_billing_intent', JSON.stringify(billingIntent));
    }
  }, [location.state?.plan, billingIntent?.plan, billingIntent?.interval]);

  useEffect(() => {
    const requestedPath = safeReturnTo(location.state?.returnTo);
    if (requestedPath) window.sessionStorage.setItem('qore_auth_return_to', requestedPath);
  }, [location.state?.returnTo]);

  // Redirect if already authenticated
  useEffect(() => {
    if (!authLoading && user) {
      navigate(intendedPath, { replace: true, state: billingIntent });
      window.sessionStorage.removeItem('qore_billing_intent');
      window.sessionStorage.removeItem('qore_auth_return_to');
    }
  }, [user, authLoading, navigate, intendedPath]);

  // Mode state
  const [mode, setMode] = useState<'login' | 'signup'>(location.state?.mode || 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'apple' | null>(null);

  useEffect(() => {
    if (location.state?.mode === 'login' || location.state?.mode === 'signup') {
      setMode(location.state.mode);
    }
  }, [location.state]);

  const toggleMode = (newMode: 'login' | 'signup') => {
    setMode(newMode);
    setError('');
    setSuccess('');
    setPassword('');
    setConfirmPassword('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (password.length < 12) {
        setError('Your password must be at least 12 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === 'signup') {
        const { error } = await signUp(email, password, fullName.trim());
        if (error) {
          setError(formatAuthError(error.message));
        } else {
          trackEvent('signup_completed', { method: 'email' });
          navigate(intendedPath, { replace: true, state: billingIntent });
          window.sessionStorage.removeItem('qore_billing_intent');
          window.sessionStorage.removeItem('qore_auth_return_to');
        }
      } else {
        const { error } = await signIn(email, password);
        if (error) {
          setError(formatAuthError(error.message));
        } else {
          navigate(intendedPath, { replace: true, state: billingIntent });
          window.sessionStorage.removeItem('qore_billing_intent');
          window.sessionStorage.removeItem('qore_auth_return_to');
        }
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleOAuthSignIn = async (provider: 'google' | 'apple') => {
    setError('');
    setSuccess('');
    setOauthLoading(provider);
    try {
      const oauthReturnTo = intendedPath.startsWith('/redeem') ? '/redeem' : intendedPath;
      const { error } = await signInWithOAuth(provider, oauthReturnTo);
      if (error) {
        setError(formatAuthError(error.message));
      }
    } catch {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setOauthLoading(null);
    }
  };

  return (
    <AuthLayout>
      {/* Mobile Brand Headline */}
      <div className="qore-auth__mobile-brand">
        <h1 className="qore-auth__mobile-headline">
          BUILD BETTER PROGRAMS <span className="text-acid">FASTER.</span>
        </h1>
      </div>

      {/* Mode Switcher Tabs (Single Control) */}
      <div className="qore-auth__mode-switcher" role="tablist" aria-label="Authentication mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          onClick={() => toggleMode('login')}
          className={`qore-auth__mode-tab ${mode === 'login' ? 'qore-auth__mode-tab--active' : ''}`}
        >
          Log In
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signup'}
          onClick={() => toggleMode('signup')}
          className={`qore-auth__mode-tab ${mode === 'signup' ? 'qore-auth__mode-tab--active' : ''}`}
        >
          Create Account
        </button>
      </div>

      {/* Title Block */}
      <div className="qore-auth__title-block">
        <h2 className="qore-auth__title">
          {mode === 'login' ? 'WELCOME BACK.' : 'START BUILDING.'}
        </h2>
        <p className="qore-auth__subtitle">
          {mode === 'login'
            ? 'Log in to continue to QORE.'
            : 'Create your account and continue directly to QORE.'}
        </p>

        {mode === 'signup' && location.state?.plan === 'starter' && location.state?.interval === 'monthly' && (
          <div style={{ marginTop: '0.75rem', padding: '0.75rem 1rem', background: 'rgba(213, 246, 2, 0.08)', border: '1px solid rgba(213, 246, 2, 0.3)', borderRadius: '10px', fontSize: '0.82rem', color: '#FFFFFF', lineHeight: '1.5' }}>
            <strong style={{ color: '#D5F602', display: 'block', marginBottom: '0.2rem' }}>Starter Monthly Plan Selected</strong>
            7-day free trial included. $0 today, then $9.99/month unless canceled.
          </div>
        )}
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="qore-auth__form">
        {/* Error Alert */}
        {error && (
          <div className="qore-auth__error" role="alert">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Success Alert */}
        {success && (
          <div className="qore-auth__success" aria-live="polite">
            <CheckCircle2 size={16} className="shrink-0 mt-0.5 text-acid" />
            <span>{success}</span>
          </div>
        )}

        {/* Google OAuth Button */}
        <button
          type="button"
          disabled={!!oauthLoading || loading}
          onClick={() => handleOAuthSignIn('google')}
          className="qore-auth__oauth-btn"
        >
          {oauthLoading === 'google' ? (
            <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
              <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
              <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
              <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
            </svg>
          )}
          <span>Continue with Google</span>
        </button>

        {/* Divider */}
        <div className="qore-auth__divider">
          <div className="qore-auth__divider-line" />
          <span className="qore-auth__divider-text">or continue with email</span>
          <div className="qore-auth__divider-line" />
        </div>

        {/* Form Fields */}
        <div className="qore-auth__fields">
          {/* Full Name Input (Sign Up mode) */}
          {mode === 'signup' && (
            <div className="qore-auth__field">
              <label className="qore-auth__label" htmlFor="fullName">Full Name</label>
              <div className="qore-auth__input-wrap">
                <input
                  className="qore-auth__input"
                  id="fullName"
                  name="fullName"
                  placeholder="Alex Carter"
                  required
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                />
              </div>
            </div>
          )}

          {/* Email Input */}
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
                autoComplete="email"
              />
            </div>
          </div>

          {/* Password Input */}
          <div className="qore-auth__field">
            <div className="qore-auth__label-row">
              <label className="qore-auth__label" htmlFor="password">Password</label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => navigate('/forgot-password')}
                  className="qore-auth__forgot-link"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="qore-auth__input-wrap">
              <input
                className="qore-auth__input qore-auth__input--has-action"
                id="password"
                name="password"
                placeholder={mode === 'signup' ? 'Min. 12 characters' : 'Enter your password'}
                required
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              />
              <button
                type="button"
                className="qore-auth__password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Confirm Password Input (Sign Up mode) */}
          {mode === 'signup' && (
            <div className="qore-auth__field">
              <label className="qore-auth__label" htmlFor="confirmPassword">Confirm Password</label>
              <div className="qore-auth__input-wrap">
                <input
                  className="qore-auth__input qore-auth__input--has-action"
                  id="confirmPassword"
                  name="confirmPassword"
                  placeholder="Confirm your password"
                  required
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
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
          )}
        </div>

        {/* Submit CTA Button */}
        <button
          disabled={loading || !!oauthLoading}
          className="qore-auth__submit"
          type="submit"
        >
          {loading ? (
            <span>{mode === 'login' ? 'Logging in…' : 'Creating account…'}</span>
          ) : (
            <>
              <span>{mode === 'login' ? 'Log In' : 'Create Account'}</span>
              <ArrowRight size={18} strokeWidth={2.5} />
            </>
          )}
        </button>

        {/* Legal Consent Notice (Signup mode) */}
        {mode === 'signup' && (
          <p className="qore-auth__legal-notice">
            By creating an account, you agree to QORE’s{' '}
            <a href={ROUTES.TERMS} onClick={(e) => { e.preventDefault(); navigate(ROUTES.TERMS); }}>
              Terms of Service
            </a>{' '}
            and acknowledge the{' '}
            <a href={ROUTES.PRIVACY} onClick={(e) => { e.preventDefault(); navigate(ROUTES.PRIVACY); }}>
              Privacy Policy
            </a>.
          </p>
        )}
      </form>
    </AuthLayout>
  );
}

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'The email or password is incorrect.';
  }
  if (lower.includes('user already registered')) {
    return 'Account creation could not be completed. Check your details or try signing in.';
  }
  if (lower.includes('password') && lower.includes('at least')) {
    return 'Your password must be at least 12 characters long.';
  }
  if (lower.includes('email')) {
    return 'Please enter a valid email address.';
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }
  return 'Authentication could not be completed. Please try again.';
}
