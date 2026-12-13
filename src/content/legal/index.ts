import { LegalPageContent } from './types';
import { securityContent } from './security';
import { privacyContent } from './privacy';
import { termsContent } from './terms';
import { cookiesContent } from './cookies';

export * from './types';

export const LEGAL_PAGES: Record<LegalPageContent['slug'], LegalPageContent> = {
  security: securityContent,
  privacy: privacyContent,
  terms: termsContent,
  cookies: cookiesContent,
};

export function getLegalPageContent(slug: LegalPageContent['slug']): LegalPageContent {
  return LEGAL_PAGES[slug] || LEGAL_PAGES.security;
}
