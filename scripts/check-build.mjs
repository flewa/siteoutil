// Vérifications SEO et performance sur le site construit (dist/). Échoue (code 1) au premier lot d'erreurs.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const DIST = 'dist';
const LOCALES = ['en', 'fr'];
const errors = [];

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const all = (html, re) => [...html.matchAll(re)].map((m) => m[1]);
const one = (html, re) => html.match(re)?.[1];

const pages = walk(DIST)
  .filter((f) => f.endsWith('.html'))
  .map((file) => ({ file: relative(DIST, file).split(sep).join('/'), html: readFileSync(file, 'utf8') }))
  // Pages de redirection générées par Astro : pas de contenu à vérifier.
  .filter(({ html }) => !/<meta http-equiv="refresh"/i.test(html));

const titles = new Map();
const descriptions = new Map();

for (const { file, html } of pages) {
  const err = (msg) => errors.push(`${file} : ${msg}`);
  const isIndexable = !/<meta name="robots" content="noindex"/.test(html);

  const h1s = html.match(/<h1[\s>]/g) ?? [];
  if (h1s.length !== 1) err(`${h1s.length} balises H1 (il en faut exactement 1)`);

  const lang = one(html, /<html[^>]*\slang="([^"]+)"/);
  if (!lang) err('attribut lang manquant sur <html>');

  if (!isIndexable) continue;

  const title = one(html, /<title>([^<]*)<\/title>/);
  const description = one(html, /<meta name="description" content="([^"]*)"/);
  if (!title) err('balise <title> manquante');
  if (!description) err('meta description manquante');
  if (title) titles.set(title, [...(titles.get(title) ?? []), file]);
  if (description) descriptions.set(description, [...(descriptions.get(description) ?? []), file]);

  const canonical = one(html, /<link rel="canonical" href="([^"]+)"/);
  if (!canonical) err('URL canonique manquante');

  const hreflangs = all(html, /<link rel="alternate" hreflang="([^"]+)"/g);
  for (const l of [...LOCALES, 'x-default']) {
    if (!hreflangs.includes(l)) err(`hreflang="${l}" manquant`);
  }

  if (!/<script type="application\/ld\+json">/.test(html)) err('JSON-LD manquant');

  // Pages d'outil : 3 liens vers des outils proches.
  if (html.includes('id="tool"')) {
    const related = html.match(/aria-labelledby="related-title"[\s\S]*?<\/section>/)?.[0] ?? '';
    const links = related.match(/<a [^>]*class="tool-card"/g) ?? [];
    if (links.length !== 3) err(`${links.length} liens vers des outils proches (il en faut 3)`);
  }
}

for (const [value, files] of titles) if (files.length > 1) errors.push(`Title en double « ${value} » : ${files.join(', ')}`);
for (const files of descriptions.values())
  if (files.length > 1) errors.push(`Meta description en double : ${files.join(', ')}`);

if (errors.length) {
  console.error(`\n✗ check-build : ${errors.length} problème(s)\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ check-build : ${pages.length} pages vérifiées`);
