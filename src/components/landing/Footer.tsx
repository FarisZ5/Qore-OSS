import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../config/routes';

export default function Footer() {
  const navigate = useNavigate();

  const platformLinks = [
    { label: 'Product', href: '#product' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
  ];

  const legalLinks = [
    { label: 'Contact', href: ROUTES.CONTACT },
    { label: 'Security', href: ROUTES.SECURITY },
    { label: 'Privacy', href: ROUTES.PRIVACY },
    { label: 'Terms', href: ROUTES.TERMS },
    { label: 'Cookies', href: ROUTES.COOKIES },
  ];

  return (
    <footer className="footer-wrap" id="footer">
      <div className="landing-container">
        <div className="footer-grid">
          {/* Brand Column */}
          <div>
            <a href={ROUTES.HOME} className="landing-nav__logo" style={{ textDecoration: 'none', marginBottom: '1.25rem', display: 'inline-block' }}>
              <img src="/qore2.png" alt="QORE Logo" style={{ height: '32px', width: 'auto', objectFit: 'contain' }} />
            </a>
            <p style={{ color: 'var(--q-gray)', fontSize: '0.88rem', maxWidth: '320px', lineHeight: '1.6', margin: 0 }}>
              Create personalized workouts, organize clients, plan nutrition, and deliver professional programs from one focused workspace.
            </p>
          </div>

          {/* Platform Navigation Column */}
          <div>
            <div className="font-mono" style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', color: '#FFF', marginBottom: '1rem' }}>
              PLATFORM
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {platformLinks.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    onClick={(e) => {
                      if (l.href.startsWith('/')) {
                        e.preventDefault();
                        navigate(l.href);
                      }
                    }}
                    className="landing-nav__link"
                    style={{ fontSize: '0.85rem' }}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal Column */}
          <div>
            <div className="font-mono" style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', color: '#FFF', marginBottom: '1rem' }}>
              LEGAL
            </div>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {legalLinks.map((l) => (
                <li key={l.label}>
                  <a
                    href={l.href}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(l.href);
                    }}
                    className="landing-nav__link"
                    style={{ fontSize: '0.85rem' }}
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Mobile App Column (Right side of footer) */}
          <div>
            <div className="font-mono" style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.12em', color: '#FFF', marginBottom: '1rem' }}>
              MOBILE APP
            </div>
            <a
              href={ROUTES.MOBILE_APP}
              onClick={(e) => {
                e.preventDefault();
                navigate(ROUTES.MOBILE_APP);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.65rem 0.85rem',
                borderRadius: '12px',
                background: '#0B0B0B',
                border: '1px solid rgba(255, 255, 255, 0.12)',
                textDecoration: 'none',
                transition: 'all 0.2s ease',
              }}
              className="footer-app-link"
            >
              <img
                src="/qore-icon2.png"
                alt="QORE Mobile App Icon"
                style={{
                  width: '38px',
                  height: '38px',
                  borderRadius: '9px',
                  objectFit: 'cover',
                  display: 'block',
                  flexShrink: 0,
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF', lineHeight: 1.2 }}>
                  Mobile App
                </span>
                <span className="font-mono" style={{ fontSize: '0.68rem', color: 'rgba(213, 246, 2, 0.85)', fontWeight: 600 }}>
                  Coming soon
                </span>
              </div>
            </a>
          </div>
        </div>

        <div style={{ borderTop: '1px solid rgba(255,255,255,0.06)', marginTop: '3.5rem', paddingTop: '1.5rem', textAlign: 'center' }}>
          <span className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--q-gray)' }}>
            © 2026 QORE®. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}
