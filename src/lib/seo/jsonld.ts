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
    '@id': websiteId(homePath),
    name: SITE_NAME,
    url: absoluteUrl(homePath),
    inLanguage: locale,
    description,
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]): JsonLd {
  const last = items[items.length - 1];
  return {
    '@type': 'BreadcrumbList',
    ...(last && { '@id': `${absoluteUrl(last.path)}#breadcrumb` }),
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

export const websiteId = (homePath: string) => `${absoluteUrl(homePath)}#website`;

export function webPageLd(args: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  homePath: string;
  dateModified?: Date;
  mainEntityId?: string;
}): JsonLd {
  const url = absoluteUrl(args.path);
  return {
    '@type': 'WebPage',
    '@id': `${url}#webpage`,
    url,
    name: args.title,
    description: args.description,
    inLanguage: args.locale,
    isPartOf: { '@id': websiteId(args.homePath) },
    breadcrumb: { '@id': `${url}#breadcrumb` },
    ...(args.dateModified && { dateModified: args.dateModified.toISOString().slice(0, 10) }),
    ...(args.mainEntityId && { mainEntity: { '@id': args.mainEntityId } }),
  };
}

export function toolLd(args: {
  tool: Tool;
  locale: Locale;
  path: string;
  homePath: string;
  name: string;
  description: string;
  featureList?: string[];
}): JsonLd {
  const url = absoluteUrl(args.path);
  const base: JsonLd = {
    '@type': args.tool.schemaType,
    '@id': `${url}#app`,
    name: args.name,
    url,
    description: args.description,
    inLanguage: args.locale,
    isPartOf: { '@id': websiteId(args.homePath) },
    isAccessibleForFree: true,
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  };
  if (args.featureList?.length) base.featureList = args.featureList;
  if (args.tool.permissions) base.permissions = args.tool.permissions;
  if (args.tool.schemaType === 'WebApplication') return { ...base, applicationCategory: 'UtilitiesApplication' };
  return { ...base, applicationCategory: 'GameApplication', gamePlatform: 'Web browser', playMode: 'SinglePlayer' };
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
