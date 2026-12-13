import { useEffect } from 'react';
import NavBar from '../components/landing/NavBar';
import Footer from '../components/landing/Footer';
import SEO from '../components/SEO';
import { siteUrl, SUPPORT_EMAIL } from '../config/site';

export default function ContactPage() {
  useEffect(() => window.scrollTo(0, 0), []);
  return (
    <div className="min-h-[100dvh] bg-white flex flex-col">
      <SEO title="Contact Qore | Product and Account Questions" description="Contact information and support availability for Qore." canonical={siteUrl('/contact')} />
      <NavBar />
      <main className="public-page public-page--narrow">
        <span className="landing-section-tag">Contact</span>
        <h1>How Can We Help?</h1>
        <p className="public-page__lead">For account access, billing, privacy, or product questions, contact support by email.</p>
        <section className="contact-notice">
          <h2>Email support</h2>
          <p>
            Send your request to{' '}
            <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            Do not include passwords, payment card details, or sensitive medical information.
          </p>
        </section>
      </main>
      <Footer />
    </div>
  );
}
