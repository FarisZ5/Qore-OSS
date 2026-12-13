import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { ROUTES, getSignupState, getLoginState } from '../../config/routes';
import { trackEvent } from '../../lib/analytics';
import { useComingSoon } from '../../contexts/ComingSoonContext';

export default function NavBar() {
  const navigate = useNavigate();
  const { isComingSoon, openComingSoonModal } = useComingSoon();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape' && mobileOpen) {
      setMobileOpen(false);
    }
  }, [mobileOpen]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen]);

  const handleSignup = () => {
    if (isComingSoon) {
      openComingSoonModal();
      return;
    }
    trackEvent('primary_cta_clicked', { placement: 'nav' });
    trackEvent('signup_started', { placement: 'nav' });
    navigate(ROUTES.LOGIN, { state: getSignupState() });
  };

  const handleLogin = () => {
    if (isComingSoon) {
      openComingSoonModal();
      return;
    }
    navigate(ROUTES.LOGIN, { state: getLoginState() });
  };

  return (
    <>
      <nav
        className={`landing-nav ${scrolled ? 'landing-nav--scrolled' : ''}`}
        aria-label="Main navigation"
      >
        <div className="landing-nav__inner">
          {/* Logo */}
          <a
            href={ROUTES.HOME}
            className="landing-nav__logo"
            aria-label="QORE — Homepage"
            onClick={(e) => {
              if (window.location.pathname === '/') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          >
            <img src="/qore2.png" alt="QORE Logo" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
          </a>

          {/* Desktop Links */}
          <div className="landing-nav__links">
            <a href="#product" className="landing-nav__link">Product</a>
            <a href="#how-it-works" className="landing-nav__link">How It Works</a>
            <a href="#pricing" className="landing-nav__link">Pricing</a>
          </div>

          {/* Actions */}
          <div className="landing-nav__actions">
            {!isComingSoon && (
              <button onClick={handleLogin} className="landing-nav__login">
                Log In
              </button>
            )}
            <button onClick={handleSignup} className="landing-nav__cta">
              {isComingSoon ? 'Coming Soon' : 'Start Building'}
            </button>
            <button
              className="landing-nav__mobile-toggle"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-menu"
            >
              {mobileOpen ? <X size={20} aria-hidden="true" /> : <Menu size={20} aria-hidden="true" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <div
        id="mobile-nav-menu"
        className={`landing-mobile-menu ${mobileOpen ? 'landing-mobile-menu--open' : ''}`}
        aria-hidden={!mobileOpen}
        role="dialog"
        aria-label="Navigation menu"
      >
        <div className="landing-mobile-menu__inner">
          <a
            href="#product"
            onClick={() => setMobileOpen(false)}
            className="landing-mobile-menu__link"
            tabIndex={mobileOpen ? 0 : -1}
          >
            Product
          </a>
          <a
            href="#how-it-works"
            onClick={() => setMobileOpen(false)}
            className="landing-mobile-menu__link"
            tabIndex={mobileOpen ? 0 : -1}
          >
            How It Works
          </a>
          <a
            href="#pricing"
            onClick={() => setMobileOpen(false)}
            className="landing-mobile-menu__link"
            tabIndex={mobileOpen ? 0 : -1}
          >
            Pricing
          </a>

          <button
            onClick={() => { setMobileOpen(false); handleSignup(); }}
            className="q-btn q-btn--acid"
            style={{ width: '100%', marginTop: '1rem' }}
            tabIndex={mobileOpen ? 0 : -1}
          >
            {isComingSoon ? 'Coming Soon' : 'Start Building'}
          </button>
          {!isComingSoon && (
            <button
              onClick={() => { setMobileOpen(false); handleLogin(); }}
              className="q-btn q-btn--dark-pill"
              style={{ width: '100%' }}
              tabIndex={mobileOpen ? 0 : -1}
            >
              Log In
            </button>
          )}
        </div>
      </div>
    </>
  );
}
