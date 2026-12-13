import { useEffect, useState } from 'react';
import {
  getTrackingConsent,
  isMetaTrackingConfigured,
  onTrackingConsentChange,
  setTrackingConsent,
  TrackingConsentState,
} from '../../lib/trackingConsent';
import { initMetaPixel } from '../../lib/metaPixel';

/**
 * Displays a minimal opt-in consent prompt ONLY when the self-hosted
 * administrator explicitly enables optional Meta Pixel tracking and the
 * visitor has not yet recorded a consent choice.
 */
export default function TrackingConsentBanner() {
  const [configured] = useState(() => isMetaTrackingConfigured());
  const [consent, setConsent] = useState<TrackingConsentState>(() => getTrackingConsent());

  useEffect(() => {
    return onTrackingConsentChange(setConsent);
  }, []);

  if (!configured || consent !== 'unset') {
    return null;
  }

  const handleAccept = () => {
    setTrackingConsent('granted');
    initMetaPixel();
  };

  const handleDecline = () => {
    setTrackingConsent('denied');
  };

  return (
    <div
      role="dialog"
      aria-label="Analytics and tracking consent"
      className="fixed bottom-4 right-4 z-[90] max-w-md rounded-2xl border border-white/15 bg-[#0B0B0B]/95 p-4 text-white shadow-2xl backdrop-blur-md"
    >
      <p className="text-xs font-mono uppercase tracking-wider text-[#CEFF00] mb-1">
        Privacy Preference
      </p>
      <p className="text-xs text-neutral-300 leading-relaxed mb-3">
        This instance has optional conversion analytics configured. No third-party tracking scripts are loaded unless you opt in.
      </p>
      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleDecline}
          className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-neutral-300 hover:bg-white/10 transition-colors cursor-pointer"
        >
          Decline
        </button>
        <button
          type="button"
          onClick={handleAccept}
          className="px-3 py-1.5 rounded-lg bg-[#CEFF00] text-black text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
        >
          Accept Analytics
        </button>
      </div>
    </div>
  );
}
