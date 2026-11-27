import { describe, expect, it } from 'vitest';
import { LOCALES } from '~/i18n/config';
import { CATEGORIES, TOOLS } from './registry';

describe('registre des outils', () => {
  it('a des ids uniques', () => {
    const ids = TOOLS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(LOCALES)('a des slugs uniques et propres en %s', (locale) => {
    const slugs = TOOLS.map((t) => t.slug[locale]);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it('lie chaque outil à 3 outils existants, différents et distincts de lui-même', () => {
    const ids = new Set(TOOLS.map((t) => t.id));
    for (const tool of TOOLS) {
      expect(new Set(tool.related).size, tool.id).toBe(3);
      expect(tool.related, tool.id).not.toContain(tool.id);
      for (const r of tool.related) expect(ids.has(r), `${tool.id} → ${r}`).toBe(true);
    }
  });

  it('range chaque outil dans une catégorie connue', () => {
    const cats = new Set(CATEGORIES.map((c) => c.id));
    for (const tool of TOOLS) expect(cats.has(tool.category), tool.id).toBe(true);
  });

  it('a un nom et un résumé dans chaque langue', () => {
    for (const tool of TOOLS) {
      for (const l of LOCALES) {
        expect(tool.name[l], `${tool.id} ${l}`).toBeTruthy();
        expect(tool.summary[l], `${tool.id} ${l}`).toBeTruthy();
      }
    }
  });
});
