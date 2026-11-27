import { SITE_NAME, SITE_URL } from '~/site.config';
import type { Locale } from '~/i18n/config';
import type { Tool } from '~/tools/registry';

export type JsonLd = Record<string, unknown>;

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).href;
}

export function websiteLd(locale: Locale, homePath: string, description: string): JsonLd {
  return {
    '@type': 'WebSite',
    '@id': `${absoluteUrl(homePath)}#website`,
    name: SITE_NAME,
    url: absoluteUrl(homePath),
    inLanguage: locale,
    description,
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function itemListLd(items: { name: string; path: string }[]): JsonLd {
  return {
    '@type': 'ItemList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      url: absoluteUrl(item.path),
    })),
  };
}

export function toolLd(args: {
  tool: Tool;
  locale: Locale;
  path: string;
  name: string;
  description: string;
  featureList?: string[];
}): JsonLd {
  const base: JsonLd = {
    '@type': args.tool.schemaType,
    name: args.name,
    url: absoluteUrl(args.path),
    description: args.description,
    inLanguage: args.locale,
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  if (args.featureList?.length) base.featureList = args.featureList;
  if (args.tool.schemaType === 'WebApplication') {
    return { ...base, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', browserRequirements: 'Requires JavaScript' };
  }
  return { ...base, gamePlatform: 'Web browser', playMode: 'SinglePlayer' };
}

export function faqLd(items: { question: string; answer: string }[]): JsonLd {
  return {
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: { '@type': 'Answer', text: item.answer },
    })),
  };
}

/** Regroupe plusieurs entités dans un seul bloc @graph. */
export function graph(...nodes: JsonLd[]): JsonLd {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

/** Sérialise en évitant qu'un « </script> » dans le contenu ferme la balise. */
export function serializeLd(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
