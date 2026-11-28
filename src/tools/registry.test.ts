import { describe, expect, it } from 'vitest';
import { LOCALES } from '~/i18n/config';
import { CATEGORIES, TOOLS, getRelatedTools, type Tool } from './registry';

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

  it('affiche toujours 3 outils proches en ligne, distincts et différents de l’outil', () => {
    for (const tool of TOOLS.filter((t) => t.status === 'live')) {
      const related = getRelatedTools(tool);
      expect(related.map((t) => t.status), tool.id).toEqual(['live', 'live', 'live']);
      expect(new Set(related).size, tool.id).toBe(3);
      expect(related, tool.id).not.toContain(tool);
    }
  });

  it('garde les outils proches choisis quand ils sont en ligne, et remplace les autres par des voisins', () => {
    const t = (id: string, category: Tool['category'], status: Tool['status'], related: string[]): Tool => ({
      id, category, status, related: related as Tool['related'], icon: 'x', schemaType: 'WebApplication',
      slug: { en: id, fr: id }, name: { en: id, fr: id }, summary: { en: id, fr: id },
    });
    const tools = [
      t('a', 'games', 'live', ['b', 'c', 'd']),
      t('b', 'games', 'live', ['a', 'c', 'd']),
      t('c', 'games', 'planned', ['e', 'a', 'b']),
      t('d', 'images', 'planned', ['a', 'b', 'c']),
      t('e', 'text', 'live', ['a', 'b', 'f']),
      t('f', 'gaming', 'live', ['a', 'b', 'e']),
    ];
    // b reste ; c et d (prévus) sont remplacés par f puis e, des catégories voisines de « games » (gaming, puis text).
    expect(getRelatedTools(tools[0]!, tools).map((x) => x.id)).toEqual(['b', 'f', 'e']);
    // Quand c sort, il reprend sa place.
    tools[2] = { ...tools[2]!, status: 'live' };
    expect(getRelatedTools(tools[0]!, tools).map((x) => x.id)).toEqual(['b', 'c', 'f']);
  });
});
