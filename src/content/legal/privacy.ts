import { LegalPageContent } from './types';
import { siteUrl, SUPPORT_EMAIL } from '../../config/site';

export const privacyContent: LegalPageContent = {
  slug: 'privacy',
  eyebrow: 'QORE / TRUST CENTER',
  title: 'YOUR DATA. CLEARLY EXPLAINED.',
  subtitle: 'This policy outlines how QORE processes account information, coach-entered client data, workout plans, and AI parameters.',
  effectiveDate: 'July 22, 2026',
  lastUpdated: 'July 27, 2026',
  status: 'published',
  metaTitle: 'Privacy Policy | QORE Trust Center',
  metaDescription: 'Read how QORE handles coach account data, client records, workout programs, payment billing, and AI generation parameters.',
  canonicalUrl: siteUrl('/privacy'),
  contactHeading: 'PRIVACY QUESTIONS & REQUESTS',
  contactDescription: 'For privacy inquiries, account deletion requests, or questions about how data is processed within your workspace, contact us.',
  contactEmail: SUPPORT_EMAIL,
  sections: [
    {
      id: 'scope-and-services',
      number: '01',
      title: 'Scope and Covered Services',
      plainLanguageSummary: 'This Privacy Policy applies to the QORE web application, public website, subscription services, and related support interactions.',
      paragraphs: [
        'QORE provides an online software workspace for fitness coaches and trainers to create workout programs, manage client details, plan nutrition targets, and generate training materials.',
        'This policy explains what information is collected, how it is used to deliver workspace functionality, and how data privacy is maintained across our platform.',
      ],
    },
    {
      id: 'account-information',
      number: '02',
      title: 'Account Information You Provide',
      plainLanguageSummary: 'We process basic account credentials and profile details required to create and authenticate your QORE account.',
      paragraphs: [
        'When you register for a QORE account, authentication data including your name, email address, password hash, and profile preferences are managed securely through Supabase Auth.',
        'We use account information strictly to authenticate your sessions, maintain your subscription state, provide customer support, and communicate essential service notices.',
      ],
    },
    {
      id: 'coach-entered-client-data',
      number: '03',
      title: 'Coach-Entered Client Information',
      plainLanguageSummary: 'Coaches may input client profiles, training parameters, body measurements, and notes into their isolated workspace.',
      paragraphs: [
        'To build personalized workout plans, coaches can input client details such as full name, email, fitness goals, age, height, weight, training experience, and exercise considerations.',
        'Coaches are responsible for maintaining an appropriate legal basis or consent before entering client information. QORE acts as a data processor providing software tools; QORE is not a medical provider, electronic health record system, or healthcare entity.',
      ],
      callout: {
        title: 'HEALTH & FITNESS SCOPE',
        body: 'QORE is a fitness-planning software tool. Sensitive diagnostic medical data should not be entered into client profile fields.',
        type: 'info',
      },
    },
    {
      id: 'workout-data-records',
      number: '04',
      title: 'Workout Programs and Generated Records',
      plainLanguageSummary: 'Workout plans, exercise routines, and PDF program exports created in your account belong to your workspace.',
      paragraphs: [
        'Workout records created manually or generated with AI assistance are saved in the database under your coach profile ID. Row Level Security policies restrict read and write access strictly to your authenticated session.',
        'Program exports generate PDF files locally for delivery to your clients. QORE does not publish client workout plans publicly.',
      ],
    },
    {
      id: 'ai-processing-scope',
      number: '05',
      title: 'AI Processing Scope and Boundaries',
      plainLanguageSummary: 'AI workout generation uses Google Gemini via an Edge Function with anonymized training parameters.',
      paragraphs: [
        'When you use the AI workout generator, program criteria (goal, frequency, fitness level, available equipment, age, height, weight, and limitations) are transmitted to Google Gemini (gemini-2.5-flash) via a Supabase Edge Function.',
        'Client names, email addresses, and contact details are excluded from AI request payloads. Generation parameters are used solely to produce the requested workout JSON structure.',
      ],
    },
    {
      id: 'payment-processing-data',
      number: '06',
      title: 'Payment and Billing Information',
      plainLanguageSummary: 'Subscription payments, checkout flows, and renewals are handled by Lemon Squeezy as merchant of record.',
      paragraphs: [
        'When you subscribe to a paid QORE plan, payment details are collected directly by Lemon Squeezy. QORE does not receive or store full payment card numbers.',
        'QORE stores non-sensitive customer identifiers, active plan identifiers, billing status, and subscription portal references returned by Lemon Squeezy to enable feature entitlements.',
      ],
    },
    {
      id: 'analytics-and-browser-storage',
      number: '07',
      title: 'Analytics and Browser Storage',
      plainLanguageSummary: 'QORE uses essential browser storage for authentication sessions and local attribution tracking with automatic PII redaction.',
      paragraphs: [
        'Essential authentication tokens are stored in browser localStorage under the key qore-auth-session. Campaign attribution parameters are temporarily held in sessionStorage under qore_attribution.',
        'Internal event logging captures workspace usage milestones (such as program exports or AI generation attempts). Event parameters automatically filter out sensitive PII fields including names, emails, client health entries, and workout content.',
      ],
    },
    {
      id: 'data-retention-and-deletion',
      number: '08',
      title: 'Data Retention and Account Deletion',
      plainLanguageSummary: 'Coaches can delete client records in-app. Full account deletion and data requests can be submitted via email support.',
      paragraphs: [
        'Coaches can delete individual client records and workout drafts directly within the QORE dashboard at any time.',
        `We retain account information for as long as your account remains active or as reasonably necessary to fulfill service functions, prevent fraud, and comply with applicable legal obligations. Complete account deletion requests can be submitted by contacting ${SUPPORT_EMAIL}.`,
      ],
    },
    {
      id: 'user-rights-and-updates',
      number: '09',
      title: 'Privacy Rights and Policy Updates',
      plainLanguageSummary: 'Depending on your location, applicable privacy laws may provide rights regarding access, correction, or deletion of personal data.',
      paragraphs: [
        'Depending on where you reside, you may have rights under applicable privacy laws to request access to, correction of, or deletion of your personal data held by QORE.',
        'We may update this Privacy Policy from time to time to reflect workspace enhancements or legal requirements. Material updates will be published on this page with a revised effective date.',
      ],
    },
  ],
};
