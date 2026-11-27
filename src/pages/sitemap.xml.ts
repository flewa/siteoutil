import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { DEFAULT_LOCALE, LOCALES } from '~/i18n/config';
import { homeAlternates, toolAlternates, type Alternates } from '~/i18n/utils';
import { absoluteUrl } from '~/lib/seo/jsonld';
import { getLiveTools } from '~/tools/registry';

/**
 * Sitemap généré depuis le registre : une entrée par page et par langue, chacune avec ses variantes hreflang
 * (le module sitemap d'Astro ne sait pas relier des slugs traduits).
 */
export const GET: APIRoute = async () => {
  const entries = await getCollection('tools');
  const updated = new Map(entries.map((e) => [e.id, e.data.updated]));

  const groups: { alternates: Alternates; lastmod: (locale: string) => Date | undefined }[] = [
    { alternates: homeAlternates(), lastmod: () => undefined },
    ...getLiveTools().map((tool) => ({
      alternates: toolAlternates(tool),
      lastmod: (locale: string) => updated.get(`${locale}/${tool.id}`),
    })),
  ];

  const urls = groups.flatMap(({ alternates, lastmod }) =>
    LOCALES.map((locale) => {
      const links = [
        ...LOCALES.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${absoluteUrl(alternates[l])}"/>`),
        `<xhtml:link rel="alternate" hreflang="x-default" href="${absoluteUrl(alternates[DEFAULT_LOCALE])}"/>`,
      ];
      const date = lastmod(locale);
      return [
        '<url>',
        `<loc>${absoluteUrl(alternates[locale])}</loc>`,
        date ? `<lastmod>${date.toISOString().slice(0, 10)}</lastmod>` : '',
        ...links,
        '</url>',
      ].join('');
    }),
  );

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
    urls.join('\n') +
    '\n</urlset>\n';

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
