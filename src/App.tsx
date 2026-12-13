import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthProvider';
import { ComingSoonProvider, useComingSoon } from './contexts/ComingSoonContext';
import ComingSoonModal from './components/common/ComingSoonModal';
import ProtectedRoute from './components/auth/ProtectedRoute';
import SEO from './components/SEO';
import NavBar from './components/landing/NavBar';
import CapabilityStrip from './components/landing/CapabilityStrip';
import OneWorkspace from './components/landing/OneWorkspace';
import ProductShowcase from './components/landing/ProductShowcase';
import AudienceSplit from './components/landing/AudienceSplit';
import FeaturesGrid from './components/landing/FeaturesGrid';
import HowItWorks from './components/landing/HowItWorks';
import ComparisonSection from './components/landing/ComparisonSection';
import PDFShowcase from './components/landing/PDFShowcase';
import PricingSection from './components/landing/PricingSection';
import CTABanner from './components/landing/CTABanner';
import Footer from './components/landing/Footer';
import { FileText, QrCode, Sparkles } from 'lucide-react';
import { dispatchPrerenderReady } from './lib/prerender';
import { captureAttribution, trackEvent } from './lib/analytics';
import { ROUTES, getSignupState } from './config/routes';
import { siteUrl } from './config/site';
import TrackingConsentBanner from './components/common/TrackingConsentBanner';

// ─── Lazy-loaded route pages ────────────────────────────────────────────────
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const UpdatePasswordPage = lazy(() => import('./pages/UpdatePasswordPage'));
const RedeemPage = lazy(() => import('./pages/RedeemPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const BlogPage = lazy(() => import('./pages/BlogPage'));
const AppPage = lazy(() => import('./pages/AppPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const CookiePage = lazy(() => import('./pages/CookiePage'));
const SecurityPage = lazy(() => import('./pages/SecurityPage'));

function PageLoader() {
  return (
    <div className="w-full h-dvh flex items-center justify-center bg-black text-white">
      <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
    </div>
  );
}

// ─── Hero Section ────────────────────────────────────────────────────────────
function Hero() {
  const navigate = useNavigate();
  const { isComingSoon, openComingSoonModal } = useComingSoon();

  const scrollToWorkflow = () =>
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <header className="hero-container">
      <div className="landing-container">
        <div className="hero-card">
          {/* Top Bar */}
          <div className="hero-topbar">
            <div className="landing-eyebrow">
              <span>★</span> WORKOUT &amp; CLIENT WORKSPACE
            </div>
            <div className="text-acid font-display" style={{ fontSize: '1.2rem' }}>★</div>
          </div>

          {/* Main Grid */}
          <div className="hero-grid">
            {/* Left Copy */}
            <div className="hero-left">
              <div>
                <h1 className="hero-headline">
                  BUILD BETTER <br />
                  WORKOUT PLANS <br />
                  <span className="text-acid">FASTER.</span>
                </h1>
                <p className="hero-subtext">
                  Create personalized workouts, organize clients, plan nutrition and deliver professional programs from one focused workspace.
                </p>
                <div className="hero-actions">
                  <button
                    onClick={() => {
                      if (isComingSoon) {
                        openComingSoonModal();
                        return;
                      }
                      trackEvent('primary_cta_clicked', { placement: 'hero' });
                      trackEvent('signup_started', { placement: 'hero' });
                      navigate(ROUTES.LOGIN, { state: getSignupState() });
                    }}
                    className="q-btn q-btn--acid"
                  >
                    {isComingSoon ? 'Coming Soon' : 'Start Building — It\'s Free'}
                  </button>
                  <button onClick={scrollToWorkflow} className="q-btn q-btn--dark-pill">
                    See How QORE Works
                  </button>
                </div>
              </div>

              {/* Parallel Capability Badges */}
              <div className="hero-capability-row">
                <div className="capability-item">
                  <span className="capability-item__title">AI-Powered</span>
                  <span className="capability-item__desc">Workout creation</span>
                </div>
                <div className="capability-item">
                  <span className="capability-item__title">One Workspace</span>
                  <span className="capability-item__desc">Workouts, clients &amp; nutrition</span>
                </div>
                <div className="capability-item">
                  <span className="capability-item__title">Professional Output</span>
                  <span className="capability-item__desc">PDFs with exercise QR links</span>
                </div>
              </div>
            </div>

            {/* Right Visual Widget */}
            <div className="hero-right">
              <div className="hero-widget">
                <div className="hero-widget__header">
                  <div className="hero-widget__client">
                    <div className="client-avatar">JL</div>
                    <div className="client-info">
                      <h4>Jordan Lee</h4>
                      <p>Strength Foundation · Day 1</p>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--q-acid)', fontFamily: 'var(--q-font-mono)', background: 'var(--q-acid-dim)', padding: '0.2rem 0.5rem', borderRadius: '4px', display: 'flex', alignItems: 'center', gap: '3px' }}>
                    <Sparkles size={11} /> AI READY
                  </div>
                </div>

                <div className="widget-exercise-list">
                  <div className="widget-exercise-row">
                    <span className="widget-exercise-title">Back Squat</span>
                    <div className="widget-exercise-meta">
                      <span>4×6–8</span>
                      <strong style={{ color: 'var(--q-acid)' }}>RPE 7</strong>
                      <span className="qr-pill"><QrCode size={10} /> QR</span>
                    </div>
                  </div>
                  <div className="widget-exercise-row">
                    <span className="widget-exercise-title">Romanian Deadlift</span>
                    <div className="widget-exercise-meta">
                      <span>3×8–10</span>
                      <strong style={{ color: 'var(--q-acid)' }}>RPE 7</strong>
                      <span className="qr-pill"><QrCode size={10} /> QR</span>
                    </div>
                  </div>
                  <div className="widget-exercise-row">
                    <span className="widget-exercise-title">Bulgarian Split Squat</span>
                    <div className="widget-exercise-meta">
                      <span>3×10/side</span>
                      <strong style={{ color: 'var(--q-acid)' }}>RPE 8</strong>
                      <span className="qr-pill"><QrCode size={10} /> QR</span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                  <span className="font-mono" style={{ fontSize: '0.65rem', color: 'var(--q-gray)' }}>3 EXERCISES · 10 SETS</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (isComingSoon) {
                        openComingSoonModal();
                        return;
                      }
                      navigate(ROUTES.LOGIN, { state: getSignupState() });
                    }}
                    className="q-btn q-btn--acid"
                    style={{ height: '34px', padding: '0 0.85rem', fontSize: '0.7rem' }}
                  >
                    <FileText size={12} /> EXPORT PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

// ─── Home Page ───────────────────────────────────────────────────────────────
function HomePage() {
  useEffect(() => { captureAttribution(); trackEvent('homepage_viewed'); }, []);

  return (
    <div className="relative min-h-dvh w-full overflow-hidden bg-black text-white">
      <SEO
        title="AI Workout Builder & Client Workspace | QORE"
        description="Create personalized workouts, organize clients, plan nutrition and export professional PDFs with exercise video QR codes."
        canonical={siteUrl('/')}
      />
      <div className="promo-banner">
        <p>🎉 <strong>Free 7-day trial</strong> — Start building today!</p>
      </div>
      <div className="relative">
        <NavBar />
        <Hero />
      </div>

      {/* 13-Section Sequence */}
      <CapabilityStrip />
      <OneWorkspace />
      <ProductShowcase />
      <AudienceSplit />
      <FeaturesGrid />
      <HowItWorks />
      <ComparisonSection />
      <PDFShowcase />
      <PricingSection />
      <CTABanner />
      <Footer />
    </div>
  );
}

function PrerenderReady() {
  const location = useLocation();

  useEffect(() => {
    dispatchPrerenderReady();

    const timeoutIds = [0, 50, 100, 250, 500, 1000, 2000].map((delay) =>
      window.setTimeout(dispatchPrerenderReady, delay)
    );

    return () => {
      timeoutIds.forEach((timeoutId) => window.clearTimeout(timeoutId));
    };
  }, [location.pathname]);

  return null;
}

export default function App() {
  return (
    <ComingSoonProvider>
      <BrowserRouter>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path={ROUTES.HOME} element={<HomePage />} />
            <Route path={ROUTES.ABOUT} element={<AboutPage />} />
            <Route path={ROUTES.CONTACT} element={<ContactPage />} />
            <Route path={ROUTES.BLOG} element={<BlogPage />} />
            <Route path="/app" element={<AppPage />} />
            <Route path={ROUTES.PRIVACY} element={<PrivacyPage />} />
            <Route path={ROUTES.TERMS} element={<TermsPage />} />
            <Route path={ROUTES.COOKIES} element={<CookiePage />} />
            <Route path={ROUTES.SECURITY} element={<SecurityPage />} />
            <Route
              path={ROUTES.LOGIN}
              element={
                <AuthProvider>
                  <LoginPage />
                </AuthProvider>
              }
            />
            <Route
              path={ROUTES.FORGOT_PASSWORD}
              element={
                <AuthProvider>
                  <ForgotPasswordPage />
                </AuthProvider>
              }
            />
            <Route
              path={ROUTES.UPDATE_PASSWORD}
              element={
                <AuthProvider>
                  <UpdatePasswordPage />
                </AuthProvider>
              }
            />
            <Route
              path="/redeem"
              element={
                <AuthProvider>
                  <RedeemPage />
                </AuthProvider>
              }
            />
            <Route
              path="/dashboard/*"
              element={
                <AuthProvider>
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                </AuthProvider>
              }
            />
            <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
          </Routes>
          <ComingSoonModal />
          <TrackingConsentBanner />
          <PrerenderReady />
        </Suspense>
      </BrowserRouter>
    </ComingSoonProvider>
  );
}
