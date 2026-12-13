import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { LegalSectionItem } from '../../content/legal/types';

interface LegalTableOfContentsProps {
  sections: LegalSectionItem[];
  variant?: 'desktop' | 'mobile';
}

export function LegalTableOfContents({ sections, variant = 'desktop' }: LegalTableOfContentsProps) {
  const [activeId, setActiveId] = useState<string>(sections[0]?.id || '');
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleEntries = entries.filter((e) => e.isIntersecting);
        if (visibleEntries.length > 0) {
          setActiveId(visibleEntries[0].target.id);
        }
      },
      { rootMargin: '-100px 0px -60% 0px', threshold: 0.1 }
    );

    sections.forEach((section) => {
      const el = document.getElementById(section.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [sections]);

  const handleScrollTo = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      window.history.pushState(null, '', `#${id}`);
      setActiveId(id);
      if (variant === 'mobile') setMobileOpen(false);
    }
  };

  if (variant === 'mobile') {
    const activeSection = sections.find((s) => s.id === activeId) || sections[0];

    return (
      <div className="w-full">
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="legal-mobile-toc-toggle"
          aria-expanded={mobileOpen}
          aria-controls="mobile-toc-drawer"
        >
          <span>On This Page: {activeSection ? `${activeSection.number}. ${activeSection.title}` : 'Sections'}</span>
          {mobileOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
        </button>

        {mobileOpen && (
          <div id="mobile-toc-drawer" className="legal-mobile-toc-drawer">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                onClick={(e) => handleScrollTo(e, section.id)}
                className={`legal-toc__link ${activeId === section.id ? 'legal-toc__link--active' : ''}`}
              >
                <span className="legal-toc__num">{section.number}</span>
                <span>{section.title}</span>
              </a>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <nav className="legal-toc" aria-label="Table of contents">
      <div className="legal-toc__header">On This Page</div>
      <ul className="legal-toc__nav">
        {sections.map((section) => {
          const isActive = activeId === section.id;
          return (
            <li key={section.id}>
              <a
                href={`#${section.id}`}
                onClick={(e) => handleScrollTo(e, section.id)}
                className={`legal-toc__link ${isActive ? 'legal-toc__link--active' : ''}`}
                aria-current={isActive ? 'true' : undefined}
              >
                <span className="legal-toc__num">{section.number}</span>
                <span>{section.title}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
