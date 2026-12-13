export interface LegalSectionItem {
  id: string;
  title: string;
  number: string;
  plainLanguageSummary?: string;
  paragraphs: string[];
  bulletLists?: { intro?: string; items: string[] }[];
  tableData?: { headers: string[]; rows: string[][] };
  callout?: {
    title: string;
    body: string;
    type?: 'info' | 'security' | 'billing' | 'disclaimer';
  };
}

export interface LegalPageContent {
  slug: 'security' | 'privacy' | 'terms' | 'cookies';
  title: string;
  subtitle: string;
  eyebrow: string;
  effectiveDate: string;
  lastUpdated: string;
  status: 'published' | 'draft';
  metaTitle: string;
  metaDescription: string;
  canonicalUrl: string;
  sections: LegalSectionItem[];
  contactHeading: string;
  contactDescription: string;
  contactEmail: string;
}
