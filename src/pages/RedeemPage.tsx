import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthLayout } from '../components/auth/AuthLayout';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabaseClient';
import { edgeFunctionErrorMessage } from '../lib/edgeFunctionError';

type ActivationState = 'ready' | 'activating' | 'success' | 'error';

const messages: Record<string, string> = {
  activation_unavailable: 'AppSumo activation is temporarily unavailable. Please try again later.',
  activation_failed: 'We could not verify this AppSumo license. Start the activation again from your AppSumo account.',
  license_inactive: 'This AppSumo license is inactive or has been refunded.',
  rate_limited: 'Too many activation attempts. Please wait a few minutes and try again from AppSumo.',
};

function takeActivationClaim(search: string) {
  const params = new URLSearchParams(search);
  const claim = params.get('claim');
  if (claim && /^[A-Za-z0-9_-]{40,100}$/.test(claim)) {
    window.sessionStorage.setItem('qore_appsumo_claim', claim);
    return claim;
  }
  return window.sessionStorage.getItem('qore_appsumo_claim') ?? '';
}

export default function RedeemPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, loading } = useAuth();
  const [claim] = useState(() => takeActivationClaim(location.search));
  const errorCode = new URLSearchParams(location.search).get('error');
  const [state, setState] = useState<ActivationState>(errorCode ? 'error' : claim ? 'ready' : 'error');
  const [message, setMessage] = useState(
    errorCode ? messages[errorCode] ?? messages.activation_failed
      : claim ? '' : 'Start activation from the Products page in your AppSumo account.',
  );
  const started = useRef(false);

  useEffect(() => {
    if (location.search) navigate('/redeem', { replace: true });
  }, [location.search, navigate]);

  useEffect(() => {
    if (!user || !claim || started.current || errorCode) return;
    started.current = true;
    setState('activating');
    void (async () => {
      const { data, error } = await supabase.functions.invoke('appsumo-oauth', {
        body: { claim },
      });
      if (error || !['claimed', 'already_claimed'].includes(String(data?.state))) {
        const resultState = String(data?.state ?? '');
        const safeMessage = resultState === 'claimed_by_another'
          ? 'This AppSumo license is already linked to another QORE account.'
          : resultState === 'account_has_license'
            ? 'This QORE account already has a different active AppSumo license.'
            : resultState === 'deactivated'
              ? 'This AppSumo license has been deactivated or refunded.'
              : resultState === 'expired'
                ? 'This activation link expired. Start activation again from your AppSumo account.'
                : await edgeFunctionErrorMessage('appsumo-oauth', data, error);
        setMessage(safeMessage);
        setState('error');
        return;
      }
      window.sessionStorage.removeItem('qore_appsumo_claim');
      window.sessionStorage.removeItem('qore_auth_return_to');
      setMessage(`${String(data.tier ?? 'AppSumo')} lifetime access is now active.`);
      setState('success');
    })();
  }, [claim, errorCode, user]);

  if (loading) return <div className="auth-loading-screen"><div className="auth-loading-spinner" /></div>;
  if (!user) return <Navigate to="/login" replace state={{ returnTo: '/redeem', mode: 'login' }} />;

  return (
    <AuthLayout>
      <div className="qore-auth__title-block">
        <h1 className="qore-auth__title">APPSUMO LIFETIME ACCESS.</h1>
        <p className="qore-auth__subtitle">Connect your verified AppSumo purchase to this QORE account.</p>
      </div>
      <div className="qore-auth__form">
        {state === 'activating' && (
          <div className="qore-auth__success" aria-live="polite">
            <Loader2 size={17} className="animate-spin shrink-0" />
            <span>Verifying your AppSumo license…</span>
          </div>
        )}
        {state === 'success' && (
          <div className="qore-auth__success" role="status">
            <CheckCircle2 size={17} className="shrink-0 text-acid" />
            <span>{message}</span>
          </div>
        )}
        {state === 'error' && (
          <div className="qore-auth__error" role="alert">
            <AlertCircle size={17} className="shrink-0" />
            <span>{message}</span>
          </div>
        )}
        {state === 'success' ? (
          <button className="qore-auth__submit" type="button" onClick={() => navigate('/dashboard/subscription', { replace: true })}>
            View lifetime plan
          </button>
        ) : state === 'error' ? (
          <a className="qore-auth__submit" href="https://appsumo.com/account/products/" rel="noreferrer">
            Return to AppSumo
          </a>
        ) : null}
      </div>
    </AuthLayout>
  );
}
