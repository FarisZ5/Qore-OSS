import React from 'react';
import { ShieldCheck, Clock, Calendar } from 'lucide-react';
import { LegalPageContent } from '../../content/legal/types';

interface LegalHeroProps {
  content: LegalPageContent;
}

export function LegalHero({ content }: LegalHeroProps) {
  return (
    <header className="legal-hero">
      <div className="legal-container">
        <div className="legal-hero__eyebrow">
          <span className="legal-hero__eyebrow-star">★</span>
          <span>{content.eyebrow}</span>
        </div>

        <h1 className="legal-hero__title">{content.title}</h1>
        <p className="legal-hero__subtitle">{content.subtitle}</p>

        <div className="legal-hero__meta">
          <div className="legal-hero__meta-item">
            <Calendar size={13} aria-hidden="true" />
            <span>Effective:</span>
            <span className="legal-hero__meta-value">{content.effectiveDate}</span>
          </div>

          <div className="legal-hero__meta-item">
            <Clock size={13} aria-hidden="true" />
            <span>Last Updated:</span>
            <span className="legal-hero__meta-value">{content.lastUpdated}</span>
          </div>

          <div className="legal-hero__status-badge">
            <ShieldCheck size={12} aria-hidden="true" />
            <span>Verified Document</span>
          </div>
        </div>
      </div>
    </header>
  );
}
