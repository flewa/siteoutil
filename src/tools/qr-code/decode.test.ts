/**
 * Aller-retour réel : texte → matrice → pixels → décodage par jsQR (un vrai lecteur de QR codes).
 * Prouve que les codes produits se scannent, y compris avec la zone du logo effacée.
 */
import jsQR from 'jsqr';
import { describe, expect, it } from 'vitest';
import { clearLogoArea, emailPayload, encodeMatrix, type Ecc, type Matrix, vcardPayload, wifiPayload } from './logic';

function toPixels(matrix: Matrix, margin = 4, scale = 4) {
  const total = (matrix.length + margin * 2) * scale;
  const data = new Uint8ClampedArray(total * total * 4).fill(255);
  matrix.forEach((row, y) =>
    row.forEach((on, x) => {
      if (!on) return;
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const i = (((y + margin) * scale + dy) * total + (x + margin) * scale + dx) * 4;
          data[i] = data[i + 1] = data[i + 2] = 0;
        }
      }
    }),
  );
  return { data, size: total };
}

function scan(payload: string, ecc: Ecc, withLogo = false): string | undefined {
  const r = encodeMatrix(payload, ecc);
  if (!r.ok) throw new Error('encodage impossible');
  const matrix = withLogo ? clearLogoArea(r.matrix) : r.matrix;
  const { data, size } = toPixels(matrix);
  return jsQR(data, size, size)?.data;
}

describe('les QR codes générés se scannent', () => {
  it.each(['L', 'M', 'Q', 'H'] as Ecc[])('lien en correction %s', (ecc) => {
    expect(scan('https://example.com/menu?table=12', ecc)).toBe('https://example.com/menu?table=12');
  });

  it('texte non latin (UTF-8)', () => {
    expect(scan('Café, crème brûlée — 你好 — Привет', 'M')).toBe('Café, crème brûlée — 你好 — Привет');
  });

  it('Wi-Fi avec caractères spéciaux', () => {
    const payload = wifiPayload({ ssid: 'Maison; 5G', password: 'p@ss:"w0rd"', security: 'WPA', hidden: false })!;
    expect(scan(payload, 'M')).toBe(payload);
  });

  it('e-mail et vCard', () => {
    const mail = emailPayload({ to: 'ana@example.com', subject: 'Bonjour', body: 'Ligne 1\nLigne 2' })!;
    expect(scan(mail, 'M')).toBe(mail);
    const card = vcardPayload({ firstName: 'Ana', lastName: 'Diaz', phone: '+33 6 12 34 56 78', email: 'ana@example.com', org: 'Acme', url: 'acme.fr' })!;
    expect(scan(card, 'Q')).toBe(card);
  });

  it.each([
    'https://example.com',
    'https://example.com/a/fairly/long/path/to/a/landing-page?utm_source=print&utm_medium=poster',
  ])('avec la zone du logo effacée (correction H) : %s', (url) => {
    expect(scan(url, 'H', true)).toBe(url);
  });
});
