import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '../../config/routes';
import { LegalPageContent } from '../../content/legal/types';

interface LegalPageSwitcherProps {
  currentSlug: LegalPageContent['slug'];
  variant?: 'desktop' | 'mobile';
}

const SWITCHER_ITEMS = [
  { slug: 'security', label: 'Security', href: ROUTES.SECURITY },
  { slug: 'privacy', label: 'Privacy Policy', href: ROUTES.PRIVACY },
  { slug: 'terms', label: 'Terms of Service', href: ROUTES.TERMS },
  { slug: 'cookies', label: 'Cookie Policy', href: ROUTES.COOKIES },
] as const;

export function LegalPageSwitcher({ currentSlug, variant = 'desktop' }: LegalPageSwitcherProps) {
  const navigate = useNavigate();

  const handleNavigate = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    navigate(href);
  };

  if (variant === 'mobile') {
    return (
      <nav className="legal-mobile-switcher" aria-label="Legal routes switcher">
        {SWITCHER_ITEMS.map((item) => {
          const isActive = item.slug === currentSlug;
          return (
            <a
              key={item.slug}
              href={item.href}
              onClick={(e) => handleNavigate(e, item.href)}
              className={`legal-mobile-switcher__link ${isActive ? 'legal-mobile-switcher__link--active' : ''}`}
              aria-current={isActive ? 'page' : undefined}
            >
              {item.label}
            </a>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="legal-switcher">
      <div className="legal-switcher__label">Trust Center Pages</div>
      {SWITCHER_ITEMS.map((item) => {
        const isActive = item.slug === currentSlug;
        return (
          <a
            key={item.slug}
            href={item.href}
            onClick={(e) => handleNavigate(e, item.href)}
            className={`legal-switcher__link ${isActive ? 'legal-switcher__link--active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
          >
            <span>{item.label}</span>
            {isActive && <span className="legal-switcher__indicator" aria-hidden="true" />}
          </a>
        );
      })}
    </div>
  );
}
