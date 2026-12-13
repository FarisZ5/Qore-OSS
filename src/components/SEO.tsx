import { useEffect } from 'react';
import { BILLING_PLANS, formatPrice } from '../config/billing';
import { SITE_URL, siteUrl } from '../config/site';

interface SEOProps {
  title: string;
  description: string;
  canonical?: string;
  ogImage?: string;
  noIndex?: boolean;
}

/**
 * Lightweight SEO component that updates document.title and meta tags
 * on each page navigation. Works with React Router SPA routing.
 */
export default function SEO({
  title,
  description,
  canonical,
  ogImage = siteUrl('/og-image-wide.png'),
  noIndex = false,
}: SEOProps) {
  useEffect(() => {
    // Page title
    document.title = title;

    // Helper to set/create a meta tag
    const setMeta = (attr: string, key: string, content: string) => {
      let el = document.querySelector(`meta[${attr}="${key}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // Standard meta
    setMeta('name', 'description', description);

    // Open Graph
    setMeta('property', 'og:type', 'website');
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:image', ogImage);
    setMeta('property', 'og:image:secure_url', ogImage);
    setMeta('property', 'og:image:width', '1200');
    setMeta('property', 'og:image:height', '630');
    setMeta('property', 'og:image:type', 'image/png');
    if (canonical) {
      setMeta('property', 'og:url', canonical);
    }

    // Twitter Card
    setMeta('name', 'twitter:card', 'summary_large_image');
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'twitter:image', ogImage);

    // Canonical link
    if (canonical) {
      let link = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'canonical');
        document.head.appendChild(link);
      }
      link.setAttribute('href', canonical);
    }

    setMeta('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');

    const schemaId = 'qore-public-schema';
    document.getElementById(schemaId)?.remove();
    if (canonical === SITE_URL) {
      const script = document.createElement('script');
      script.id = schemaId;
      script.type = 'application/ld+json';
      script.text = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
          { '@type': 'Organization', '@id': siteUrl('/#organization'), name: 'Qore', url: siteUrl('/'), logo: siteUrl('/pwa-512x512.png') },
          {
            '@type': 'SoftwareApplication',
            name: 'Qore',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            url: siteUrl('/'),
            description,
            offers: BILLING_PLANS.flatMap(plan => ([
              { '@type': 'Offer', name: `${plan.name} Monthly`, price: formatPrice(plan.monthlyPrice), priceCurrency: 'USD', url: siteUrl('/#pricing') },
              { '@type': 'Offer', name: `${plan.name} Annual`, price: formatPrice(plan.annualPrice), priceCurrency: 'USD', url: siteUrl('/#pricing') },
            ])),
            publisher: { '@id': siteUrl('/#organization') },
          },
        ],
      });
      document.head.appendChild(script);
    }
  }, [title, description, canonical, ogImage, noIndex]);

  return null;
}
