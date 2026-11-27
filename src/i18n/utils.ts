import { LOCALES, type Locale } from './config';
import { UI, type UiKey } from './ui';
import type { Tool } from '~/tools/registry';

/** Traduit une clé commune, avec remplacement de {variables}. */
export function t(locale: Locale, key: UiKey, vars: Record<string, string | number> = {}): string {
  return UI[locale][key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
}

export function homePath(locale: Locale): string {
  return `/${locale}/`;
}

export function toolPath(locale: Locale, tool: Tool): string {
  return `/${locale}/${tool.slug[locale]}/`;
}

/** Chemins de la même page dans chaque langue (pour hreflang et le sélecteur de langue). */
export type Alternates = Record<Locale, string>;

export function homeAlternates(): Alternates {
  return Object.fromEntries(LOCALES.map((l) => [l, homePath(l)])) as Alternates;
}

export function toolAlternates(tool: Tool): Alternates {
  return Object.fromEntries(LOCALES.map((l) => [l, toolPath(l, tool)])) as Alternates;
}
