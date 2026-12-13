import { LegalPageContent } from './types';
import { siteUrl, SUPPORT_EMAIL } from '../../config/site';

export const cookiesContent: LegalPageContent = {
  slug: 'cookies',
  eyebrow: 'QORE / TRUST CENTER',
  title: 'COOKIES & BROWSER STORAGE.',
  subtitle: 'A factual overview of browser storage technologies, session keys, and local state used by QORE.',
  effectiveDate: 'July 22, 2026',
  lastUpdated: 'July 27, 2026',
  status: 'published',
  metaTitle: 'Cookie Policy | QORE Trust Center',
  metaDescription: 'Understand how QORE uses local browser storage keys, session persistence, and third-party payment checkout technologies.',
  canonicalUrl: siteUrl('/cookies'),
  contactHeading: 'COOKIE & STORAGE QUESTIONS',
  contactDescription: 'If you have questions about how QORE uses browser storage technologies or session keys, please get in touch.',
  contactEmail: SUPPORT_EMAIL,
  sections: [
    {
      id: 'understanding-browser-storage',
      number: '01',
      title: 'Understanding Browser Storage',
      plainLanguageSummary: 'Web applications use cookies and web storage (localStorage and sessionStorage) to keep users signed in and remember preferences.',
      paragraphs: [
        'Modern web applications rely on browser storage mechanisms to recognize returning users, preserve active sign-in sessions, and save user settings.',
        'QORE utilizes standard web storage APIs (such as localStorage and sessionStorage) and essential payment cookies to deliver a responsive, secure coaching workspace.',
      ],
    },
    {
      id: 'essential-authentication-storage',
      number: '02',
      title: 'Essential Authentication Storage',
      plainLanguageSummary: 'Supabase Auth persists your active sign-in session in browser localStorage under the key qore-auth-session.',
      paragraphs: [
        'To maintain your sign-in status without requiring your password on every page load, Supabase Auth saves your session tokens in browser localStorage under the key qore-auth-session.',
        'This functional storage is strictly necessary to authenticate API requests, refresh authorization tokens, and secure your workspace data.',
      ],
    },
    {
      id: 'interface-and-attribution-state',
      number: '03',
      title: 'Interface State and Campaign Attribution',
      plainLanguageSummary: 'Temporary session storage holds anonymous campaign parameters and workspace preference states.',
      paragraphs: [
        'When you arrive via marketing links, anonymous campaign attribution keys (such as utm_source) are temporarily held in browser sessionStorage under qore_attribution.',
        'This session data contains no personal identifiers and is automatically discarded when your browser tab closes.',
      ],
    },
    {
      id: 'third-party-checkout-storage',
      number: '04',
      title: 'Third-Party Checkout Storage',
      plainLanguageSummary: 'Opening Lemon Squeezy checkout loads that provider’s secure scripts, which may place essential payment session cookies.',
      paragraphs: [
        'When a coach opens the hosted Lemon Squeezy subscription checkout, Lemon Squeezy may set essential cookies or session identifiers necessary to process transactions, prevent fraud, and maintain checkout continuity.',
        'These checkout technologies are managed directly by Lemon Squeezy under their published privacy and cookie policies.',
      ],
    },
    {
      id: 'verified-storage-inventory',
      number: '05',
      title: 'Verified Storage Inventory',
      plainLanguageSummary: 'Below is a factual inventory of local storage keys and technologies utilized within QORE.',
      paragraphs: [
        'The table below summarizes local browser storage keys, technology types, providers, purposes, and persistence durations verified in our active software application.',
      ],
      tableData: {
        headers: ['Storage Key / Name', 'Technology Type', 'Provider', 'Purpose', 'Category', 'Duration'],
        rows: [
          [
            'qore-auth-session',
            'localStorage',
            'Supabase Auth',
            'Persists signed-in coach session tokens and refresh credentials',
            'Essential',
            'Persistent until sign-out',
          ],
          [
            'qore_attribution',
            'sessionStorage',
            'QORE',
            'Holds temporary anonymous campaign attribution parameters',
            'Functional',
            'Session duration',
          ],
          [
            'theme',
            'localStorage',
            'QORE',
            'Remembers the selected light or dark interface theme',
            'Functional',
            'Persistent until cleared',
          ],
          [
            'lemonsqueezy_*',
            'Cookie / Local',
            'Lemon Squeezy',
            'Manages hosted subscription checkout state and fraud detection',
            'Essential / Payment',
            'Session / Provider defined',
          ],
        ],
      },
    },
    {
      id: 'managing-browser-storage',
      number: '06',
      title: 'Managing Storage in Your Browser',
      plainLanguageSummary: 'You can inspect, clear, or block browser storage through your web browser preference settings.',
      paragraphs: [
        'Most modern web browsers allow you to view, delete, or block local storage and cookies through developer tools or privacy settings.',
        'Please note that clearing or blocking the essential qore-auth-session key will sign you out of your QORE workspace and require re-authentication.',
      ],
    },
  ],
};
