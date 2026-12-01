// Vérifications SEO et performance sur le site construit (dist/). Échoue (code 1) au premier lot d'erreurs.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = 'dist';
const LOCALES = ['en', 'fr'];
const errors = [];
const warnings = [];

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
const canonicals = new Set();
const gz = (text) => gzipSync(text).length;
/** Budgets (octets compressés) : JS par page. L'accueil n'embarque aucun outil. */
const JS_BUDGET = { home: 3_000, tool: 60_000 };
const weights = [];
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
  else canonicals.add(canonical);

  // Poids : JS (fichiers + scripts en ligne hors JSON-LD), CSS, HTML — compressés.
  const jsFiles = all(html, /<script type="module" src="([^"]+)"/g);
  const inlineJs = all(html, /<script(?![^>]*application\/ld\+json)(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g).join('');
  const js = jsFiles.reduce((n, src) => n + gz(readFileSync(join(DIST, src))), 0) + (inlineJs ? gz(inlineJs) : 0);
  const css = all(html, /<link rel="stylesheet" href="([^"]+)"/g).reduce((n, href) => n + gz(readFileSync(join(DIST, href))), 0);
  weights.push({ file, html: gz(html), css, js });
  const isTool = html.includes('id="tool"');
  const budget = isTool ? JS_BUDGET.tool : JS_BUDGET.home;
  if (js > budget) err(`JavaScript trop lourd : ${js} o compressés (budget ${budget} o)`);

  const hreflangs = all(html, /<link rel="alternate" hreflang="([^"]+)"/g);
  for (const l of [...LOCALES, 'x-default']) {
    if (!hreflangs.includes(l)) err(`hreflang="${l}" manquant`);
  }

  if (!/<script type="application\/ld\+json">/.test(html)) err('JSON-LD manquant');

  // Caractère de contrôle invisible (ex. un « : » remplacé par erreur) : il s'afficherait comme un carré.
  const ctrl = html.match(/.{0,20}[\x00-\x08\x0b\x0c\x0e-\x1f].{0,20}/);
  if (ctrl) err(`caractère de contrôle dans le texte : « ${ctrl[0]} »`);

  // Pages d'outil : 3 liens vers des outils proches en ligne (un outil prévu est remplacé jusqu'à sa sortie).
  if (html.includes('id="tool"')) {
    const related = html.match(/aria-labelledby="related-title"[\s\S]*?<\/section>/)?.[0] ?? '';
    const links = related.match(/<a [^>]*class="tool-card"/g) ?? [];
    if (links.length !== 3) err(`${links.length} liens vers des outils proches (il en faut 3)`);
  }

  // Typographie française : pas d'espace sécable avant : ; ? ! dans le texte visible.
  if (lang === 'fr') {
    const text = html
      .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '')
      .replace(/<[^>]+>/g, '');
    const bad = text.match(/.{0,25} [;:?!](?![\w/]).{0,10}/g);
    if (bad) err(`espace sécable avant ; : ? ! (utiliser une insécable) : ${bad.slice(0, 3).map((b) => `« ${b.trim()} »`).join(', ')}`);
  }
}

// Sitemap : exactement les pages indexables, et rien d'autre.
const sitemapPath = join(DIST, 'sitemap.xml');
if (!existsSync(sitemapPath)) errors.push('sitemap.xml manquant');
else {
  const locs = new Set(all(readFileSync(sitemapPath, 'utf8'), /<loc>([^<]+)<\/loc>/g));
  for (const c of canonicals) if (!locs.has(c)) errors.push(`Absent du sitemap : ${c}`);
  for (const l of locs) if (!canonicals.has(l)) errors.push(`Dans le sitemap mais pas une page indexable : ${l}`);
}
const robots = existsSync(join(DIST, 'robots.txt')) ? readFileSync(join(DIST, 'robots.txt'), 'utf8') : '';
if (!/^Sitemap: https?:\/\/.+\/sitemap\.xml$/m.test(robots)) errors.push('robots.txt absent ou sans ligne Sitemap');

console.log('Poids compressés (gzip) par page :');
for (const w of weights) console.log(`  ${w.file.padEnd(34)} HTML ${String(w.html).padStart(6)} o  CSS ${String(w.css).padStart(6)} o  JS ${String(w.js).padStart(6)} o`);

for (const [value, files] of titles) if (files.length > 1) errors.push(`Title en double « ${value} » : ${files.join(', ')}`);
for (const files of descriptions.values())
  if (files.length > 1) errors.push(`Meta description en double : ${files.join(', ')}`);

if (warnings.length)
  console.warn(`! check-build : ${warnings.length} avertissement(s)\n` + warnings.map((w) => `  - ${w}`).join('\n'));
if (errors.length) {
  console.error(`\n✗ check-build : ${errors.length} problème(s)\n` + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
console.log(`✓ check-build : ${pages.length} pages vérifiées`);
