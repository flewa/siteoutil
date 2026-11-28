#!/usr/bin/env node
/**
 * Signale à IndexNow (Bing, Yandex, Seznam, Naver…) les pages nouvelles ou modifiées depuis la version précédente.
 * Usage : node scripts/indexnow.mjs <dossier de la nouvelle version> [dossier de l'ancienne version]
 * Sans ancienne version, toutes les pages du sitemap sont signalées. Google n'utilise pas IndexNow (voir Search Console).
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const KEY = '66e3d3fa0198ad63d8942fdedc46bc81';
const [newDir, oldDir] = process.argv.slice(2);
if (!newDir) {
  console.error('Usage : node scripts/indexnow.mjs <nouvelle version> [ancienne version]');
  process.exit(1);
}

const sitemap = readFileSync(join(newDir, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (urls.length === 0) {
  console.log('IndexNow : sitemap vide, rien à signaler.');
  process.exit(0);
}
const { host, origin } = new URL(urls[0]);

/** Fichier HTML d'une URL de page (« /fr/sudoku/ » → « fr/sudoku/index.html »). */
const fileOf = (dir, url) => join(dir, new URL(url).pathname, 'index.html');
const hash = (file) => (existsSync(file) ? createHash('sha256').update(readFileSync(file)).digest('hex') : null);

const changed = oldDir && existsSync(oldDir) ? urls.filter((u) => hash(fileOf(newDir, u)) !== hash(fileOf(oldDir, u))) : urls;
if (changed.length === 0) {
  console.log('IndexNow : aucune page modifiée.');
  process.exit(0);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host, key: KEY, keyLocation: `${origin}/${KEY}.txt`, urlList: changed }),
});
// 200 et 202 : reçu. Une erreur ici ne doit pas faire échouer la mise en ligne.
console.log(`IndexNow : ${changed.length} page(s) signalée(s), réponse ${res.status}.`);
