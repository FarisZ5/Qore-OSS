import { LegalPageContent } from './types';
import { siteUrl, SUPPORT_EMAIL } from '../../config/site';

export const securityContent: LegalPageContent = {
  slug: 'security',
  eyebrow: 'QORE / TRUST CENTER',
  title: 'BUILT TO PROTECT YOUR WORK.',
  subtitle: 'An overview of technical and operational safeguards implemented in the QORE workspace.',
  effectiveDate: 'July 22, 2026',
  lastUpdated: 'July 27, 2026',
  status: 'published',
  metaTitle: 'Security and Safeguards | QORE Trust Center',
  metaDescription: 'Verified information about QORE authentication, database access controls, payments, and AI processing scope.',
  canonicalUrl: siteUrl('/security'),
  contactHeading: 'REPORT A SECURITY CONCERN',
  contactDescription: 'If you discover a potential security issue or have questions about how QORE safeguards project data, please contact our team.',
  contactEmail: SUPPORT_EMAIL,
  sections: [
    {
      id: 'security-overview',
      number: '01',
      title: 'Security Overview',
      plainLanguageSummary: 'QORE uses layered technical and operational safeguards designed to protect coach accounts, client profiles, and workout data.',
      paragraphs: [
        'QORE approaches application security through disciplined access controls, restricted database policies, and minimized client-side exposure of operational secrets.',
        'This page describes security mechanisms verified within the active codebase and production configuration. It does not claim formal independent certifications, regulatory seals, or unverified operational guarantees.',
      ],
    },
    {
      id: 'authentication-account-protection',
      number: '02',
      title: 'Authentication and Account Protection',
      plainLanguageSummary: 'User accounts are authenticated using Supabase Auth with encrypted password handling and secure session token management.',
      paragraphs: [
        'Account registration, email/password authentication, and password-reset workflows are handled through Supabase Auth.',
        'Authenticated user sessions are persisted in browser storage under the application key qore-auth-session. Access tokens are automatically refreshed by the authentication client, and password-reset links expire securely after issuance.',
      ],
      callout: {
        title: 'ACCOUNT SECURITY NOTICE',
        body: 'QORE team members will never ask you to send your password or sensitive account credentials by email or messaging channels.',
        type: 'security',
      },
    },
    {
      id: 'database-access-controls',
      number: '03',
      title: 'Database Access Controls',
      plainLanguageSummary: 'Database records use Row Level Security (RLS) policies to restrict data access to the authenticated profile owner.',
      paragraphs: [
        'QORE enforces database-level authorization via Supabase Row Level Security (RLS) across user profiles, client records, and workout plans.',
        'Database access policies check user credentials on every request, verifying that coaches can only query, create, update, or delete records associated with their authenticated account ID.',
      ],
    },
    {
      id: 'payment-processing',
      number: '04',
      title: 'Payment Processing Security',
      plainLanguageSummary: 'Subscription payments are processed through Lemon Squeezy as merchant of record. QORE does not receive or store full payment card numbers.',
      paragraphs: [
        'All checkout, subscription invoicing, and payment processing operations are managed directly by Lemon Squeezy.',
        'QORE does not process, transmit, or store raw credit card numbers. Server-side Supabase Edge Functions manage subscription events and webhooks using secure environment secrets that are never exposed in browser application bundles.',
      ],
      callout: {
        title: 'PAYMENT SECURITY',
        body: 'Subscription checkout occurs over encrypted connections provided by Lemon Squeezy. Payment card details remain entirely within the merchant provider platform.',
        type: 'billing',
      },
    },
    {
      id: 'ai-data-handling',
      number: '05',
      title: 'AI Processing and Data Boundaries',
      plainLanguageSummary: 'AI workout generation requests send anonymized program inputs to Google Gemini through a secure server-side Edge Function.',
      paragraphs: [
        'Workout generation requests submit program parameters (goal, frequency, fitness level, available equipment, age, height, and weight) alongside curated exercise library items to Google Gemini (gemini-2.5-flash) via a protected Supabase Edge Function.',
        'Client names, email addresses, and personal contact details are not included in AI generation payloads. Built-in input validation screens for high-risk health flags and requires medical clearance when medical keywords are identified.',
      ],
      callout: {
        title: 'AI OUTPUT REVIEW',
        body: 'AI-generated programs are editable drafts. Coaches and users must review all generated exercises for safety, suitability, and proper execution before delivery.',
        type: 'info',
      },
    },
    {
      id: 'data-in-transit-environment',
      number: '06',
      title: 'Data in Transit and Environment Controls',
      plainLanguageSummary: 'All communications with QORE services use HTTPS encryption in transit, and backend API keys are isolated on server infrastructure.',
      paragraphs: [
        'Web traffic between browser clients and QORE infrastructure is encrypted using Transport Layer Security (HTTPS/TLS).',
        'Sensitive API keys, database service-role credentials, and third-party secrets are stored exclusively in backend environment variables and serverless Edge Functions, preventing unauthorized client-side access.',
      ],
    },
    {
      id: 'reporting-security-issues',
      number: '07',
      title: 'Report a Security Concern',
      plainLanguageSummary: 'We welcome reports from users and researchers regarding potential security vulnerabilities or system defects.',
      paragraphs: [
        `If you believe you have discovered a security issue, vulnerability, or unexpected data behavior within QORE, please report it to our team at ${SUPPORT_EMAIL}.`,
        'We review submitted reports promptly and request that reporters provide sufficient detail to reproduce the issue without attempting unauthorized access to user data.',
      ],
    },
    {
      id: 'security-limitations',
      number: '08',
      title: 'Operational Scope and Limitations',
      plainLanguageSummary: 'No internet transmission or electronic storage method can guarantee complete immunity from security risks.',
      paragraphs: [
        'While QORE implements modern technical safeguards, access controls, and server-side secret management, no web service can guarantee absolute, uninterrupted security.',
        'We maintain regular software dependency updates, code reviews, and defensive validation practices to maintain system integrity and safeguard coach workspace data.',
      ],
    },
  ],
};
