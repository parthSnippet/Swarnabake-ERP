import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { MODULE_CAPABILITIES } from '../../data/moduleCapabilities';

interface SeoMetaConfig {
  title: string;
  description: string;
}

const DEFAULT_OG_IMAGE = '/src/assets/images/bakery_plant_hero_1796387469555.jpg';

function buildRouteSeo(pathname: string): SeoMetaConfig {
  if (pathname === '/' || pathname === '') {
    return {
      title: 'SwarnaBake ERP – Bakery Manufacturing & Dispatch',
      description:
        'Manage multi-facility bakery production, BOM costing, FEFO batch inventory, procurement, GST invoicing, and driver POD in SwarnaBake ERP.',
    };
  }

  if (pathname === '/login') {
    return {
      title: 'Portal Sign In – SwarnaBake ERP Bakery Suite',
      description:
        'Sign in to SwarnaBake ERP across 12 role-based bakery manufacturing personas including Owner, Production, Warehouse, Sales, Finance, and Driver.',
    };
  }

  const matched = MODULE_CAPABILITIES.find(
    (entry) => entry.route === pathname || pathname.startsWith(`${entry.route}/`)
  );

  if (matched) {
    const rawTitle = `${matched.tabName} – SwarnaBake ERP`;
    const title =
      rawTitle.length < 30
        ? `${matched.tabName} – SwarnaBake ERP Operations`
        : rawTitle.length > 60
        ? `${matched.tabName.slice(0, 40).trim()} – SwarnaBake ERP`
        : rawTitle;

    const baseDesc = `${matched.purpose.replace(/\.$/, '')}. ${matched.workingFeatures}`;
    const description =
      baseDesc.length > 160
        ? `${baseDesc.slice(0, 157).trimEnd()}...`
        : baseDesc.length < 120
        ? `${baseDesc} Manage live multi-facility bakery operations in SwarnaBake ERP.`.slice(0, 160)
        : baseDesc;

    return { title, description };
  }

  return {
    title: 'SwarnaBake ERP – Bakery Manufacturing & Dispatch',
    description:
      'Manage multi-facility bakery production, BOM costing, FEFO batch inventory, procurement, GST invoicing, and driver POD in SwarnaBake ERP.',
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertLink(rel: string, href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export const SeoHead: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const { title, description } = buildRouteSeo(pathname);
    const canonicalUrl = `${window.location.origin}${pathname}`;
    const ogImageUrl = `${window.location.origin}${DEFAULT_OG_IMAGE}`;

    document.title = title;

    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', 'index, follow');

    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', 'SwarnaBake ERP');
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:url', canonicalUrl);
    upsertMeta('property', 'og:image', ogImageUrl);

    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', title);
    upsertMeta('name', 'twitter:description', description);
    upsertMeta('name', 'twitter:image', ogImageUrl);

    upsertLink('canonical', canonicalUrl);

    let jsonLdScript = document.head.querySelector<HTMLScriptElement>('script#swarnabake-jsonld');
    if (!jsonLdScript) {
      jsonLdScript = document.createElement('script');
      jsonLdScript.id = 'swarnabake-jsonld';
      jsonLdScript.type = 'application/ld+json';
      document.head.appendChild(jsonLdScript);
    }

    jsonLdScript.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: title,
      url: canonicalUrl,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'All',
      description,
      publisher: {
        '@type': 'Organization',
        name: 'SwarnaBake Foods Pvt. Ltd.',
      },
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
    });
  }, [pathname]);

  return null;
};
