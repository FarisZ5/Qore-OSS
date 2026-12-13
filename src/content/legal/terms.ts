import { LegalPageContent } from './types';
import { siteUrl, SUPPORT_EMAIL } from '../../config/site';

export const termsContent: LegalPageContent = {
  slug: 'terms',
  eyebrow: 'QORE / TRUST CENTER',
  title: 'THE RULES BEHIND QORE.',
  subtitle: 'These Terms of Service govern access to and use of the QORE fitness coaching platform.',
  effectiveDate: 'July 22, 2026',
  lastUpdated: 'July 27, 2026',
  status: 'published',
  metaTitle: 'Terms of Service | QORE Trust Center',
  metaDescription: 'Read the Terms of Service governing QORE accounts, subscriptions, trial eligibility, AI workout tools, and platform usage.',
  canonicalUrl: siteUrl('/terms'),
  contactHeading: 'LEGAL & TERMS QUESTIONS',
  contactDescription: 'If you have questions regarding these Terms of Service or subscription agreements, reach out to our team.',
  contactEmail: SUPPORT_EMAIL,
  sections: [
    {
      id: 'acceptance-of-terms',
      number: '01',
      title: 'Acceptance of Terms',
      plainLanguageSummary: 'By registering for or using QORE, you agree to comply with and be bound by these Terms of Service.',
      paragraphs: [
        'These Terms of Service ("Terms") constitute a legally binding agreement between you and QORE regarding your access to and use of the QORE website, web application, and related software tools.',
        'By creating an account or accessing the service, you represent that you are at least 18 years of age (or the legal age of majority in your jurisdiction) and possess the legal authority to accept these Terms.',
      ],
    },
    {
      id: 'workspace-scope',
      number: '02',
      title: 'QORE Workspace Scope',
      plainLanguageSummary: 'QORE provides digital software tools for fitness program creation, client tracking, nutrition target planning, and program exports.',
      paragraphs: [
        'QORE delivers a specialized software workspace featuring AI-assisted workout creation, manual program editing, exercise library reference, client profile organization, nutrition target calculations, and PDF program exports with video QR links.',
        'QORE provides software infrastructure to support fitness professionals and individuals. QORE does not provide direct personal training services, medical care, or clinical instruction.',
      ],
    },
    {
      id: 'accounts-and-responsibilities',
      number: '03',
      title: 'Account Registration and Credentials',
      plainLanguageSummary: 'You are responsible for maintaining accurate account information and keeping your sign-in credentials secure.',
      paragraphs: [
        'You must provide accurate, current information when creating a QORE account and update your profile promptly if details change. You are solely responsible for maintaining the confidentiality of your account credentials and for all activities conducted under your account.',
        'Coaches and trainers using QORE to manage client records represent that they have obtained all necessary permissions from their clients before entering personal details into the workspace.',
      ],
    },
    {
      id: 'subscriptions-and-billing',
      number: '04',
      title: 'Subscriptions and Commercial Terms',
      plainLanguageSummary: 'Subscription plans, pricing, client capacities, and AI allowances are detailed on the current QORE Pricing page.',
      paragraphs: [
        'QORE offers subscription plans on monthly and annual billing cycles. Current plan tiers (including client capacity limits and monthly AI generation allowances) are published on the QORE Pricing page.',
        'Subscription payments, invoices, taxes, and automatic renewals are processed by Lemon Squeezy as merchant of record. By subscribing, you authorize Lemon Squeezy to charge your designated payment method for recurring renewal fees until cancellation.',
      ],
    },
    {
      id: 'trial-and-cancellation',
      number: '05',
      title: 'Free Trial Eligibility and Cancellation Policy',
      plainLanguageSummary: 'Trial eligibility applies once per customer. You can cancel your subscription at any time through the billing portal.',
      paragraphs: [
        'Eligible new accounts subscribing to the Starter monthly plan receive a 7-day free trial requiring valid payment details. Unless canceled before the trial period ends, the designated subscription fee will automatically bill upon trial conclusion.',
        'You may cancel your subscription at any time via the in-app Subscription management portal. Following cancellation, your paid subscription privileges continue through the end of the current billing cycle, after which automatic renewal ceases.',
      ],
      callout: {
        title: 'CANCELLATION & ACCESS',
        body: 'Canceling a subscription prevents future recurring charges. Your workspace access remains active until the end of the paid billing period.',
        type: 'billing',
      },
    },
    {
      id: 'ai-and-health-disclaimer',
      number: '06',
      title: 'AI Generator and Fitness Safety Disclaimer',
      plainLanguageSummary: 'AI workout tools generate editable drafts. Programs must be reviewed by qualified professionals and do not constitute medical advice.',
      paragraphs: [
        'AI workout features produce automated exercise suggestions based on entered parameters. Generated plans are initial drafts that must be inspected, adjusted, and approved by a qualified fitness professional prior to execution.',
        'QORE software, calculators, and AI features do not diagnose medical conditions, prescribe clinical treatment, or provide healthcare advice. Users and coaches remain entirely responsible for ensuring exercise selection matches individual physical capabilities and medical readiness.',
      ],
    },
    {
      id: 'acceptable-use',
      number: '07',
      title: 'Acceptable Use Guidelines',
      plainLanguageSummary: 'Users must use QORE lawfully and refrain from abusing system resources, security controls, or platform features.',
      paragraphs: [
        'You agree not to misuse QORE services, attempt unauthorized access to accounts or database infrastructure, upload malicious code, reverse engineer application components, or bypass API rate limits or AI generation quotas.',
        'We reserve the right to suspend or terminate accounts that violate acceptable use policies, engage in fraudulent activity, or jeopardize system stability.',
      ],
    },
    {
      id: 'availability-and-liability',
      number: '08',
      title: 'Service Availability and Limitation of Liability',
      plainLanguageSummary: 'QORE is provided on an "as is" basis. Liability is limited to the maximum extent permitted by applicable law.',
      paragraphs: [
        'While we strive for high availability and performance, QORE does not warrant uninterrupted service, error-free AI generations, or permanent data availability.',
        'To the maximum extent permitted by law, QORE shall not be liable for indirect, incidental, consequential, or punitive damages arising from your use of the platform, workout executions, or reliance on generated content.',
      ],
    },
    {
      id: 'terms-updates-and-contact',
      number: '09',
      title: 'Terms Updates and Legal Contact',
      plainLanguageSummary: 'We may modify these Terms periodically. Substantive updates will be published on this route with an updated effective date.',
      paragraphs: [
        'We reserve the right to update these Terms to reflect product changes or legal requirements. Continued use of QORE following published changes constitutes acceptance of the revised Terms.',
        `For inquiries concerning these Terms or subscription agreements, contact our team at ${SUPPORT_EMAIL}.`,
      ],
    },
  ],
};
