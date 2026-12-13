import React, { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';
import { ROUTES } from '../../config/routes';

interface AuthLayoutProps {
  children: ReactNode;
}

export function AuthLayout({ children }: AuthLayoutProps) {
  const navigate = useNavigate();

  return (
    <div className="qore-auth">
      <main className="qore-auth__main">
        {/* LEFT EDITORIAL PANEL WITH ARCHITECTURAL BACKDROP */}
        <div className="qore-auth__brand">
          <div
            className="qore-auth__brand-bg"
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(circle at 22% 20%, rgba(206, 255, 0, 0.14), transparent 48%), radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.06), transparent 45%), #09090B',
            }}
          >
            <div className="qore-auth__brand-bg-overlay" />
          </div>

          {/* Editorial Content */}
          <div className="qore-auth__brand-content">
            <div className="qore-auth__eyebrow">
              QORE / FITNESS PLANNING
            </div>

            <div className="qore-auth__brand-body">
              <h1 className="qore-auth__headline">
                BUILD BETTER <br />
                PROGRAMS <br />
                <span className="text-acid">FASTER.</span>
              </h1>

              <p className="qore-auth__subtext">
                Create structured workouts and professional fitness plans from one focused workspace.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT AUTHENTICATION FORM PANEL */}
        <div className="qore-auth__form-panel">
          {/* Top Header with Logo and Close X Button */}
          <header className="qore-auth__header">
            <a
              href={ROUTES.HOME}
              onClick={(e) => {
                e.preventDefault();
                navigate(ROUTES.HOME);
              }}
              className="qore-auth__logo"
              aria-label="QORE — Return to homepage"
            >
              <img src="/qore2.png" alt="QORE Logo" height={28} />
            </a>

            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME)}
              className="qore-auth__close-btn"
              aria-label="Close and return home"
            >
              <X size={18} />
            </button>
          </header>

          {/* Main Form Slot */}
          <div className="qore-auth__content">
            {children}
          </div>

          {/* Compact Legal Footer */}
          <footer className="qore-auth__footer">
            <div className="qore-auth__footer-links">
              <a
                href={ROUTES.TERMS}
                onClick={(e) => { e.preventDefault(); navigate(ROUTES.TERMS); }}
              >
                Terms
              </a>
              <a
                href={ROUTES.PRIVACY}
                onClick={(e) => { e.preventDefault(); navigate(ROUTES.PRIVACY); }}
              >
                Privacy
              </a>
              <a
                href={ROUTES.SECURITY}
                onClick={(e) => { e.preventDefault(); navigate(ROUTES.SECURITY); }}
              >
                Security
              </a>
            </div>
            <span className="qore-auth__copyright">© 2026 QORE</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
