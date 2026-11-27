import { describe, expect, it } from 'vitest';
import {
  CAPACITY_BYTES,
  clearLogoArea,
  colorWarning,
  contrastRatio,
  emailPayload,
  encodeMatrix,
  escapeWifi,
  matrixToPath,
  normalizeUrl,
  renderSvg,
  smsPayload,
  vcardPayload,
  wifiPayload,
} from './logic';

describe('normalizeUrl', () => {
  it('ignore une saisie vide', () => {
    expect(normalizeUrl('   ')).toBeNull();
  });
  it('ajoute https:// quand le schéma manque', () => {
    expect(normalizeUrl(' example.com/page ')).toEqual({ ok: true, value: 'https://example.com/page' });
  });
  it('garde un schéma existant', () => {
    expect(normalizeUrl('http://example.com')).toEqual({ ok: true, value: 'http://example.com' });
    expect(normalizeUrl('mailto:a@b.co')).toEqual({ ok: true, value: 'mailto:a@b.co' });
  });
  it('refuse un mot sans domaine ou une saisie avec espaces', () => {
    expect(normalizeUrl('hello')).toEqual({ ok: false, error: 'invalidUrl' });
    expect(normalizeUrl('my site.com')).toEqual({ ok: false, error: 'invalidUrl' });
  });
});

describe('formats de contenu', () => {
  it('échappe les caractères spéciaux du Wi-Fi', () => {
    expect(escapeWifi('a;b,c:d"e\\f')).toBe('a\\;b\\,c\\:d\\"e\\\\f');
  });

  it('construit un code Wi-Fi WPA, caché ou ouvert', () => {
    expect(wifiPayload({ ssid: 'Maison', password: 'p;ss', security: 'WPA', hidden: false })).toBe(
      'WIFI:T:WPA;S:Maison;P:p\\;ss;;',
    );
    expect(wifiPayload({ ssid: 'Cafe', password: 'ignored', security: 'nopass', hidden: true })).toBe(
      'WIFI:T:nopass;S:Cafe;H:true;;',
    );
    expect(wifiPayload({ ssid: '', password: 'x', security: 'WPA', hidden: false })).toBeNull();
  });

  it('construit un lien mailto avec objet et message encodés', () => {
    expect(emailPayload({ to: 'a@b.co', subject: 'Salut à toi', body: '' })).toBe('mailto:a@b.co?subject=Salut%20%C3%A0%20toi');
    expect(emailPayload({ to: 'pas-un-email', subject: '', body: '' })).toBeNull();
  });

  it('construit un SMS en nettoyant le numéro', () => {
    expect(smsPayload({ phone: '+33 6 12-34-56-78', message: 'Hello' })).toBe('SMSTO:+33612345678:Hello');
    expect(smsPayload({ phone: '12', message: '' })).toBeNull();
  });

  it('construit une vCard 3.0 échappée', () => {
    const card = vcardPayload({ firstName: 'Ana', lastName: 'Diaz; Jr', phone: '06 12', email: '', org: 'A, B', url: 'ana.dev' })!;
    expect(card.split('\r\n')).toEqual([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Diaz\\; Jr;Ana;;;',
      'FN:Ana Diaz\\; Jr',
      'ORG:A\\, B',
      'TEL;TYPE=CELL:0612',
      'URL:https://ana.dev',
      'END:VCARD',
    ]);
    expect(vcardPayload({ firstName: '', lastName: '', phone: '', email: '', org: 'Seule', url: '' })).toBeNull();
  });
});

describe('encodage', () => {
  it('encode un lien court en version 2 au plus', () => {
    const r = encodeMatrix('https://example.com', 'M');
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.version).toBeLessThanOrEqual(2);
      expect(r.matrix.length).toBe(r.version * 4 + 17);
    }
  });

  it('encode les caractères non latins en UTF-8', () => {
    expect(encodeMatrix('Привет, 你好, café', 'H').ok).toBe(true);
  });

  it('dit de combien le contenu dépasse la capacité', () => {
    const r = encodeMatrix('a'.repeat(CAPACITY_BYTES.H + 50), 'H');
    expect(r).toMatchObject({ ok: false, error: 'tooLong' });
    if (!r.ok) expect(r.over).toBe(50);
  });

  it('éteint le centre pour le logo, sans toucher aux coins', () => {
    const full = Array.from({ length: 25 }, () => Array.from({ length: 25 }, () => true));
    const cleared = clearLogoArea(full);
    expect(cleared[12]![12]).toBe(false);
    expect(cleared[0]![0]).toBe(true);
    expect(cleared[24]![24]).toBe(true);
  });

  it('fusionne les modules voisins dans le tracé', () => {
    expect(matrixToPath([[true, true, false, true]], 4)).toBe('M4 4h2v1h-2zM7 4h1v1h-1z');
  });

  it('produit un SVG avec marge, couleurs et titre échappé', () => {
    const svg = renderSvg([[true]], { fg: '#000000', bg: '#ffffff', margin: 4 }, 'A & B');
    expect(svg).toContain('viewBox="0 0 9 9"');
    expect(svg).toContain('<title>A &amp; B</title>');
    expect(svg).toContain('fill="#000000"');
  });
});

describe('couleurs', () => {
  it('calcule le contraste noir/blanc à 21', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 0);
  });
  it('signale un code clair sur fond foncé', () => {
    expect(colorWarning('#ffffff', '#000000')).toBe('inverted');
  });
  it('signale un contraste faible', () => {
    expect(colorWarning('#888888', '#aaaaaa')).toBe('lowContrast');
  });
  it('accepte un bleu foncé sur blanc', () => {
    expect(colorWarning('#1c2f94', '#ffffff')).toBeNull();
  });
});
