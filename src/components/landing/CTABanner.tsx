import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ROUTES, getSignupState } from '../../config/routes';
import { trackEvent } from '../../lib/analytics';
import { useComingSoon } from '../../contexts/ComingSoonContext';

export default function CTABanner() {
  const navigate = useNavigate();
  const { isComingSoon, openComingSoonModal } = useComingSoon();

  const handleSignup = () => {
    if (isComingSoon) {
      openComingSoonModal();
      return;
    }
    trackEvent('primary_cta_clicked', { placement: 'final_cta' });
    trackEvent('signup_started', { placement: 'final_cta' });
    navigate(ROUTES.LOGIN, { state: getSignupState() });
  };

  return (
    <section className="landing-section" id="final-cta">
      <div className="landing-container">
        <div className="final-cta-box">
          <div className="landing-eyebrow" style={{ color: 'rgba(5,6,8,0.7)', marginBottom: '0.75rem' }}>
            START NOW
          </div>
          <h2 className="final-cta-headline">
            BUILD BETTER <br />
            PROGRAMS FASTER.
          </h2>
          <p style={{ color: '#1A1C22', fontSize: '1.1rem', fontWeight: 500, maxWidth: '540px', margin: '0 auto 2.25rem', lineHeight: '1.6' }}>
            Create workouts, organize clients, plan nutrition, and deliver professional plans from one focused workspace.
          </p>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '1rem' }}>
            <button
              onClick={handleSignup}
              className="q-btn q-btn--black-pill"
              style={{ height: '52px', padding: '0 2.25rem', fontSize: '0.88rem' }}
            >
              {isComingSoon ? 'Coming Soon' : 'Start Building'} <ArrowRight size={18} />
            </button>
            <a
              href="#pricing"
              className="q-btn"
              style={{ background: 'rgba(5,6,8,0.1)', color: '#050608', borderColor: 'rgba(5,6,8,0.2)' }}
            >
              View Pricing
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
