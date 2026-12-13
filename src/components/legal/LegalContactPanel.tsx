import React from 'react';
import { Mail, ArrowUpRight } from 'lucide-react';

interface LegalContactPanelProps {
  heading: string;
  description: string;
  email: string;
}

export function LegalContactPanel({ heading, description, email }: LegalContactPanelProps) {
  return (
    <section className="legal-contact-panel" aria-label={heading}>
      <h2 className="legal-contact-panel__title">{heading}</h2>
      <p className="legal-contact-panel__desc">{description}</p>
      <a href={`mailto:${email}`} className="legal-contact-panel__action">
        <Mail size={16} aria-hidden="true" />
        <span>Contact {email}</span>
        <ArrowUpRight size={14} aria-hidden="true" />
      </a>
    </section>
  );
}
