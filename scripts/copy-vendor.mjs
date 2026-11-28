#!/usr/bin/env node
/**
 * Copie dans public/vendor les fichiers de bibliothèques chargés à la demande par le navigateur (hors bundle Vite).
 * libheif (LGPL-3.0) : décodeur HEIC en WebAssembly, chargé seulement quand on convertit une photo HEIC.
 * Lancé avant `dev` et `build` ; public/vendor n'est pas versionné.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const FILES = [
  ['node_modules/libheif-js/libheif-wasm/libheif.js', 'public/vendor/libheif/libheif.js'],
  ['node_modules/libheif-js/libheif-wasm/libheif.wasm', 'public/vendor/libheif/libheif.wasm'],
  ['node_modules/libheif-js/libheif-wasm/LICENSE', 'public/vendor/libheif/LICENSE.txt'],
];

for (const [from, to] of FILES) {
  mkdirSync(join(to, '..'), { recursive: true });
  copyFileSync(from, to);
}
console.log(`vendor : ${FILES.length} fichiers copiés`);
