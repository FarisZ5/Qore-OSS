import React from 'react';
import { ShieldCheck, Info, CreditCard, AlertTriangle } from 'lucide-react';

interface LegalCalloutProps {
  title: string;
  body: string;
  type?: 'info' | 'security' | 'billing' | 'disclaimer';
}

export function LegalCallout({ title, body, type = 'info' }: LegalCalloutProps) {
  const renderIcon = () => {
    switch (type) {
      case 'security':
        return <ShieldCheck size={14} className="text-acid" aria-hidden="true" />;
      case 'billing':
        return <CreditCard size={14} className="text-acid" aria-hidden="true" />;
      case 'disclaimer':
        return <AlertTriangle size={14} className="text-acid" aria-hidden="true" />;
      default:
        return <Info size={14} className="text-acid" aria-hidden="true" />;
    }
  };

  return (
    <aside className="legal-callout" aria-label={title}>
      <div className="legal-callout__title">
        {renderIcon()}
        <span>{title}</span>
      </div>
      <p className="legal-callout__body">{body}</p>
    </aside>
  );
}
