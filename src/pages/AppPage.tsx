import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Sparkles, Smartphone, CheckCircle2 } from 'lucide-react';
import NavBar from '../components/landing/NavBar';
import Footer from '../components/landing/Footer';
import SEO from '../components/SEO';
import { siteUrl } from '../config/site';
import { ROUTES, getSignupState } from '../config/routes';
import { trackEvent } from '../lib/analytics';
import { useComingSoon } from '../contexts/ComingSoonContext';

export default function AppPage() {
  const navigate = useNavigate();
  const { isComingSoon, openComingSoonModal } = useComingSoon();

  useEffect(() => {
    window.scrollTo(0, 0);
    trackEvent('homepage_viewed', { page: 'mobile_app_coming_soon' });
  }, []);

  const handleSignup = () => {
    if (isComingSoon) {
      openComingSoonModal();
      return;
    }
    trackEvent('primary_cta_clicked', { placement: 'mobile_app_page' });
    trackEvent('signup_started', { placement: 'mobile_app_page' });
    navigate(ROUTES.LOGIN, { state: getSignupState() });
  };

  const handleSeeWorkflow = () => {
    navigate('/#how-it-works');
  };

  const valueStatements = [
    {
      title: 'Workouts Anywhere',
      desc: 'Access structured training plans and exercise details from a focused mobile experience.',
    },
    {
      title: 'Client Access',
      desc: 'Review key coaching information and assigned client programs while away from your desk.',
    },
    {
      title: 'Planning at Hand',
      desc: 'Keep important workout parameters and nutrition target details close at hand.',
    },
    {
      title: 'Designed for Web & Mobile',
      desc: 'The mobile experience is being developed to complement the existing QORE web workspace.',
    },
  ];

  const featureRows = [
    {
      num: '01',
      name: 'WORKOUTS',
      desc: 'Access structured training plans and exercise details from a clean mobile interface.',
    },
    {
      num: '02',
      name: 'CLIENTS',
      desc: 'Review key coaching information and assigned programs while away from your desk.',
    },
    {
      num: '03',
      name: 'PLANNING',
      desc: 'Keep important workout parameters and nutrition target details close at hand.',
    },
    {
      num: '04',
      name: 'MOBILE ACCESS',
      desc: 'A companion experience designed around core QORE coaching workflows.',
    },
  ];

  return (
    <div className="app-page">
      <SEO
        title="QORE Mobile App — Coming Soon"
        description="The QORE mobile experience is in development. Use QORE on the web today and discover what is coming next."
        canonical={siteUrl('/app')}
      />

      <NavBar />

      <main>
        {/* Hero Announcement */}
        <section className="app-hero">
          <div className="app-container">
            <div className="app-hero__grid">
              {/* Left Editorial Copy */}
              <div>
                <div className="app-hero__eyebrow">
                  <span className="text-acid">★</span>
                  <span>QORE MOBILE / COMING SOON</span>
                </div>

                <h1 className="app-hero__title">
                  QORE. <br />
                  IN YOUR <br />
                  <span className="text-acid">POCKET.</span>
                </h1>

                <p className="app-hero__subtitle">
                  The QORE mobile experience is being developed as a focused companion to the QORE web workspace, bringing your workouts and client programs wherever you go.
                </p>

                <div className="app-hero__actions">
                  <button onClick={handleSignup} className="q-btn q-btn--acid">
                    {isComingSoon ? 'Coming Soon' : 'Start Using QORE'}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                  <button onClick={handleSeeWorkflow} className="q-btn q-btn--dark-pill">
                    See How QORE Works
                  </button>
                </div>
              </div>

              {/* Right App Icon Visual Centerpiece */}
              <div className="app-hero__visual">
                <div className="app-icon-frame">
                  <img
                    src="/qore-icon2.png"
                    alt="QORE mobile app icon"
                    className="app-icon-img"
                    width={200}
                    height={200}
                  />
                  <div className="app-icon-label">
                    <Smartphone size={13} aria-hidden="true" />
                    <span>QORE MOBILE</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Value Preview Section */}
        <section className="app-value">
          <div className="app-container">
            <div className="app-value__header">
              <div className="landing-eyebrow">
                <span>★</span> BUILT FOR MOVEMENT
              </div>
              <h2 className="app-value__title">
                COACH. TRAIN. <br />
                STAY READY. <span className="text-acid">ANYWHERE.</span>
              </h2>
            </div>

            <div className="app-value__grid">
              {valueStatements.map((item) => (
                <div key={item.title} className="app-value__item">
                  <div className="app-value__item-title">{item.title}</div>
                  <p className="app-value__item-desc">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Numbered Feature Rows */}
        <section className="app-features">
          <div className="app-container">
            <div className="landing-eyebrow" style={{ marginBottom: '2.5rem' }}>
              <span>★</span> FEATURE ROADMAP
            </div>

            <div className="app-features__list">
              {featureRows.map((row) => (
                <div key={row.num} className="app-features__row">
                  <span className="app-features__num">{row.num}</span>
                  <span className="app-features__name">{row.name}</span>
                  <p className="app-features__desc">{row.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Factual Launch Status Section */}
        <section className="app-status">
          <div className="app-container">
            <div className="app-status__card">
              <h2 className="app-status__title">
                COMING SOON. <br />
                <span className="text-acid">BUILT WITH PURPOSE.</span>
              </h2>

              <p className="app-status__desc">
                The QORE mobile experience is currently in development. We are focused on making the core experience clear, fast and useful on smaller screens.
              </p>

              <div className="app-status__pills">
                <div className="app-status__pill">
                  <span className="app-status__pill-dot" aria-hidden="true" />
                  <span>QORE MOBILE · IN DEVELOPMENT</span>
                </div>

                <div className="app-status__store-badge" aria-label="App Store status: coming soon">
                  <Smartphone size={13} aria-hidden="true" />
                  <span>iPhone App · Coming Soon</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Web Workspace CTA Section */}
        <section className="app-cta">
          <div className="app-container">
            <div className="app-cta__inner">
              <div className="landing-eyebrow">
                <span>★</span> AVAILABLE NOW ON WEB
              </div>

              <h2 className="app-cta__title">
                START BUILDING ON THE <span className="text-acid">WEB TODAY</span>
              </h2>

              <p className="app-cta__desc">
                Use QORE on the web today to create workouts, organize clients, and plan nutrition. Mobile is coming next.
              </p>

              <button onClick={handleSignup} className="q-btn q-btn--acid" style={{ marginTop: '0.5rem' }}>
                {isComingSoon ? 'Coming Soon' : 'Start Using QORE'}
                <ArrowUpRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
