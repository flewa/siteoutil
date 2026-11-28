import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { clampQuality, detectFormat, formatBytes, outputName, sizeChange, uniqueNames } from './logic';

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)).concat(new Array(32).fill(0)));

/** En-tête ISO BMFF minimal : boîte ftyp avec une marque principale et des marques compatibles. */
const ftyp = (major: string, ...compatible: string[]) => {
  const size = 16 + compatible.length * 4;
  return bytes([0, 0, 0, size], 'ftyp', major, [0, 0, 0, 0], ...compatible);
};

describe('detectFormat', () => {
  it('reads common signatures', () => {
    expect(detectFormat(bytes([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpeg');
    expect(detectFormat(bytes([0x89], 'PNG', [0x0d, 0x0a]))).toBe('png');
    expect(detectFormat(bytes('GIF89a'))).toBe('gif');
    expect(detectFormat(bytes('RIFF', [1, 2, 3, 4], 'WEBPVP8 '))).toBe('webp');
    expect(detectFormat(bytes('BM'))).toBe('bmp');
  });

  it('tells HEIC from AVIF by their brands', () => {
    expect(detectFormat(ftyp('heic', 'mif1', 'heic'))).toBe('heic');
    expect(detectFormat(ftyp('mif1', 'mif1', 'heic', 'hevc'))).toBe('heic');
    expect(detectFormat(ftyp('avif', 'mif1', 'miaf'))).toBe('avif');
    // AVIF annoncé seulement dans les marques compatibles.
    expect(detectFormat(ftyp('mif1', 'avif', 'mif1'))).toBe('avif');
    expect(detectFormat(ftyp('isom', 'mp41'))).toBeNull();
  });

  it('recognises the real sample files', () => {
    expect(detectFormat(new Uint8Array(readFileSync('tests/fixtures/example.heic').subarray(0, 64)))).toBe('heic');
    expect(detectFormat(new Uint8Array(readFileSync('tests/fixtures/example.avif').subarray(0, 64)))).toBe('avif');
  });

  it('refuses unknown or too short data', () => {
    expect(detectFormat(new Uint8Array([1, 2, 3]))).toBeNull();
    expect(detectFormat(bytes('%PDF-1.7'))).toBeNull();
  });
});

describe('file names', () => {
  it('swaps the extension and cleans forbidden characters', () => {
    expect(outputName('IMG_1234.HEIC', 'jpeg')).toBe('IMG_1234.jpg');
    expect(outputName('photo.de.vacances.webp', 'png')).toBe('photo.de.vacances.png');
    expect(outputName('a:b*c?.avif', 'jpeg')).toBe('a_b_c_.jpg');
    expect(outputName('.heic', 'jpeg')).toBe('image.jpg');
    expect(outputName('sans-extension', 'png')).toBe('sans-extension.png');
  });

  it('makes archive names unique, ignoring case', () => {
    expect(uniqueNames(['a.jpg', 'b.jpg', 'A.jpg', 'a.jpg', 'noext'])).toEqual(['a.jpg', 'b.jpg', 'A (2).jpg', 'a (3).jpg', 'noext']);
  });
});

describe('sizes and quality', () => {
  it('formats sizes for each language', () => {
    expect(formatBytes(850, 'en')).toBe('0.9 kB');
    expect(formatBytes(850_000, 'en')).toBe('850 kB');
    expect(formatBytes(2_400_000, 'en')).toBe('2.4 MB');
    expect(formatBytes(2_400_000, 'fr')).toMatch(/^2,4\s?Mo$/);
    expect(formatBytes(48_000, 'en')).toBe('48 kB');
  });

  it('computes the size change', () => {
    expect(sizeChange(1000, 400)).toBe(-60);
    expect(sizeChange(1000, 1500)).toBe(50);
    expect(sizeChange(0, 10)).toBe(0);
  });

  it('keeps the quality in a sensible range', () => {
    expect(clampQuality(90)).toBe(90);
    expect(clampQuality(5)).toBe(40);
    expect(clampQuality(250)).toBe(100);
    expect(clampQuality(Number.NaN)).toBe(90);
  });
});
