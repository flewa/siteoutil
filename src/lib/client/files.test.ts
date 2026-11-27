import { describe, expect, it } from 'vitest';
import { matchesAccept } from './files';

describe('matchesAccept', () => {
  it('accepte tout quand accept est vide', () => {
    expect(matchesAccept({ name: 'a.txt', type: 'text/plain' }, '')).toBe(true);
  });

  it('reconnaît une extension, sans tenir compte de la casse', () => {
    expect(matchesAccept({ name: 'IMG_0001.HEIC', type: '' }, '.heic,.heif')).toBe(true);
  });

  it('reconnaît un type MIME générique', () => {
    expect(matchesAccept({ name: 'photo.webp', type: 'image/webp' }, 'image/*')).toBe(true);
    expect(matchesAccept({ name: 'doc.pdf', type: 'application/pdf' }, 'image/*')).toBe(false);
  });

  it('reconnaît un type MIME exact', () => {
    expect(matchesAccept({ name: 'a.png', type: 'image/png' }, 'image/jpeg, image/png')).toBe(true);
    expect(matchesAccept({ name: 'a.gif', type: 'image/gif' }, 'image/jpeg, image/png')).toBe(false);
  });
});
