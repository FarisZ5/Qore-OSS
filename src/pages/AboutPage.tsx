import { useEffect } from 'react';
import NavBar from '../components/landing/NavBar';
import Footer from '../components/landing/Footer';
import SEO from '../components/SEO';
import { siteUrl } from '../config/site';

export default function AboutPage() {
  useEffect(() => window.scrollTo(0, 0), []);
  return (
    <div className="min-h-[100dvh] bg-white flex flex-col">
      <SEO title="About Qore | Program Creation for Online Coaches" description="Why Qore focuses on helping online fitness coaches organize client details, build editable workouts and export professional PDFs." canonical={siteUrl('/about')} />
      <NavBar />
      <main className="public-page">
        <span className="landing-section-tag">Why Qore</span>
        <h1>Make Program Creation Feel Focused Again.</h1>
        <p className="public-page__lead">Qore is being built for independent online fitness coaches who are tired of rebuilding the same program-creation workflow across client notes, spreadsheets, exercise links and PDF tools.</p>
        <div className="trust-grid">
          <section><h2>One clear job</h2><p>Qore organizes client information, supports manual and AI-assisted workout creation, and turns the reviewed program into a consistent PDF with exercise QR codes.</p></section>
          <section><h2>The coach stays responsible</h2><p>Generated content is a starting point. A qualified professional reviews the program and decides what is appropriate for the client before delivery.</p></section>
          <section><h2>Honest product scope</h2><p>Qore does not currently claim to replace payments, scheduling, client messaging or a complete coaching-business platform.</p></section>
        </div>
        <section className="owner-checks"><h2>Founder information still needed</h2><p>The repository does not contain a verified founder name, photo, biography, advisors, company entity or LinkedIn profile. Those details should be added only after the owner supplies and approves them.</p></section>
      </main>
      <Footer />
    </div>
  );
}
