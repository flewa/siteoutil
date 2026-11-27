import AxeBuilder from '@axe-core/playwright';
import { expect, type Page } from '@playwright/test';

/** Analyse axe sur les règles WCAG 2.x A/AA (2.2 compris). Échoue en listant chaque violation. */
export async function expectNoA11yViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  const summary = violations.map((v) => `${v.id} (${v.impact}) : ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`);
  expect(summary, summary.join('\n')).toEqual([]);
}

/** Aucun débordement horizontal de la page. */
export async function expectNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

/**
 * Cibles d'au moins 24 × 24 px (WCAG 2.2, SC 2.5.8). Les liens dans un paragraphe de texte sont exemptés.
 */
export async function expectTargetSizes(page: Page) {
  const small = await page.evaluate(() => {
    const els = [...document.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, summary, [role=tab]')];
    return els
      .filter((el) => {
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) return false;
        if (el.closest('.prose p, .prose li, .faq p, .site-footer p, .notfound p')) return false;
        // Champs visuellement masqués (input fichier) : la cible réelle est leur libellé.
        if (el.classList.contains('visually-hidden')) return false;
        return r.width < 24 || r.height < 24;
      })
      .map((el) => `${el.tagName.toLowerCase()} « ${(el.textContent ?? '').trim().slice(0, 30)} » ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`);
  });
  expect(small, small.join('\n')).toEqual([]);
}
