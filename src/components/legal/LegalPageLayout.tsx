import React, { useEffect } from 'react';
import SEO from '../SEO';
import NavBar from '../landing/NavBar';
import Footer from '../landing/Footer';
import { LegalPageContent } from '../../content/legal/types';
import { LegalHero } from './LegalHero';
import { LegalPageSwitcher } from './LegalPageSwitcher';
import { LegalTableOfContents } from './LegalTableOfContents';
import { LegalSection } from './LegalSection';
import { LegalContactPanel } from './LegalContactPanel';

interface LegalPageLayoutProps {
  content: LegalPageContent;
}

export function LegalPageLayout({ content }: LegalPageLayoutProps) {
  useEffect(() => {
    // Scroll to top or target hash if present in URL
    if (window.location.hash) {
      const id = window.location.hash.replace('#', '');
      const el = document.getElementById(id);
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth' }), 100);
        return;
      }
    }
    window.scrollTo(0, 0);
  }, [content.slug]);

  return (
    <div className="legal-page-wrap">
      <SEO
        title={content.metaTitle}
        description={content.metaDescription}
        canonical={content.canonicalUrl}
      />

      <NavBar />

      <LegalHero content={content} />

      <main className="legal-main">
        <div className="legal-container">
          {/* Mobile switcher and TOC disclosure */}
          <div className="legal-mobile-bar">
            <LegalPageSwitcher currentSlug={content.slug} variant="mobile" />
            <LegalTableOfContents sections={content.sections} variant="mobile" />
          </div>

          <div className="legal-grid">
            {/* Left Rail (Desktop Sticky Navigation) */}
            <aside className="legal-rail">
              <LegalPageSwitcher currentSlug={content.slug} variant="desktop" />
              <LegalTableOfContents sections={content.sections} variant="desktop" />
            </aside>

            {/* Right Reading Content Column */}
            <div className="legal-content">
              {content.sections.map((section) => (
                <LegalSection key={section.id} section={section} />
              ))}

              <LegalContactPanel
                heading={content.contactHeading}
                description={content.contactDescription}
                email={content.contactEmail}
              />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
