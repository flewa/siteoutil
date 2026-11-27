/**
 * Géométrie du clavier (en unités de touche) et libellés par disposition.
 * Les touches sont repérées par `event.code` : la position physique, indépendante de la disposition.
 */

export type LayoutId = 'us' | 'uk' | 'fr' | 'de';
export const LAYOUT_IDS: LayoutId[] = ['us', 'uk', 'fr', 'de'];

/** Forme physique : ANSI (US) ou ISO (Europe, touche en plus à côté de Maj gauche, Entrée haute). */
export const PHYSICAL: Record<LayoutId, 'ansi' | 'iso'> = { us: 'ansi', uk: 'iso', fr: 'iso', de: 'iso' };

export interface KeyRect {
  code: string;
  x: number;
  y: number;
  w: number;
  h: number;
  numpad?: boolean;
}

export const WIDTH_FULL = 22.5;
export const WIDTH_COMPACT = 18.25;
export const HEIGHT = 6.25;

const row = (codes: string[], x: number, y: number, w = 1): KeyRect[] => codes.map((code, i) => ({ code, x: x + i * w, y, w, h: 1 }));
const letters = (s: string) => [...s].map((c) => `Key${c}`);

export function keyRects(physical: 'ansi' | 'iso'): KeyRect[] {
  const iso = physical === 'iso';
  const keys: KeyRect[] = [
    // Rangée des fonctions
    { code: 'Escape', x: 0, y: 0, w: 1, h: 1 },
    ...row(['F1', 'F2', 'F3', 'F4'], 2, 0),
    ...row(['F5', 'F6', 'F7', 'F8'], 6.5, 0),
    ...row(['F9', 'F10', 'F11', 'F12'], 11, 0),
    ...row(['PrintScreen', 'ScrollLock', 'Pause'], 15.25, 0),
    // Chiffres
    ...row(['Backquote', ...'1234567890'.split('').map((d) => `Digit${d}`), 'Minus', 'Equal'], 0, 1.25),
    { code: 'Backspace', x: 13, y: 1.25, w: 2, h: 1 },
    ...row(['Insert', 'Home', 'PageUp'], 15.25, 1.25),
    // Lettres, rangée du haut
    { code: 'Tab', x: 0, y: 2.25, w: 1.5, h: 1 },
    ...row([...letters('QWERTYUIOP'), 'BracketLeft', 'BracketRight'], 1.5, 2.25),
    ...(iso ? [{ code: 'Enter', x: 13.75, y: 2.25, w: 1.25, h: 2 }] : [{ code: 'Backslash', x: 13.5, y: 2.25, w: 1.5, h: 1 }]),
    ...row(['Delete', 'End', 'PageDown'], 15.25, 2.25),
    // Rangée du milieu
    { code: 'CapsLock', x: 0, y: 3.25, w: 1.75, h: 1 },
    ...row([...letters('ASDFGHJKL'), 'Semicolon', 'Quote'], 1.75, 3.25),
    ...(iso ? [{ code: 'Backslash', x: 12.75, y: 3.25, w: 1, h: 1 }] : [{ code: 'Enter', x: 12.75, y: 3.25, w: 2.25, h: 1 }]),
    // Rangée du bas
    ...(iso
      ? [
          { code: 'ShiftLeft', x: 0, y: 4.25, w: 1.25, h: 1 },
          { code: 'IntlBackslash', x: 1.25, y: 4.25, w: 1, h: 1 },
        ]
      : [{ code: 'ShiftLeft', x: 0, y: 4.25, w: 2.25, h: 1 }]),
    ...row([...letters('ZXCVBNM'), 'Comma', 'Period', 'Slash'], 2.25, 4.25),
    { code: 'ShiftRight', x: 12.25, y: 4.25, w: 2.75, h: 1 },
    { code: 'ArrowUp', x: 16.25, y: 4.25, w: 1, h: 1 },
    // Rangée de la barre d'espace
    ...row(['ControlLeft', 'MetaLeft', 'AltLeft'], 0, 5.25, 1.25),
    { code: 'Space', x: 3.75, y: 5.25, w: 6.25, h: 1 },
    ...row(['AltRight', 'MetaRight', 'ContextMenu', 'ControlRight'], 10, 5.25, 1.25),
    ...row(['ArrowLeft', 'ArrowDown', 'ArrowRight'], 15.25, 5.25),
  ];
  const numpad: KeyRect[] = [
    ...row(['NumLock', 'NumpadDivide', 'NumpadMultiply', 'NumpadSubtract'], 18.5, 1.25),
    ...row(['Numpad7', 'Numpad8', 'Numpad9'], 18.5, 2.25),
    { code: 'NumpadAdd', x: 21.5, y: 2.25, w: 1, h: 2 },
    ...row(['Numpad4', 'Numpad5', 'Numpad6'], 18.5, 3.25),
    ...row(['Numpad1', 'Numpad2', 'Numpad3'], 18.5, 4.25),
    { code: 'NumpadEnter', x: 21.5, y: 4.25, w: 1, h: 2 },
    { code: 'Numpad0', x: 18.5, y: 5.25, w: 2, h: 1 },
    { code: 'NumpadDecimal', x: 20.5, y: 5.25, w: 1, h: 1 },
  ].map((k) => ({ ...k, numpad: true }));
  return [...keys, ...numpad];
}

/** Codes distincts affichés (une touche = un code, même si Entrée ISO occupe deux rangées). */
export function keyCodes(physical: 'ansi' | 'iso', withNumpad: boolean): string[] {
  return [...new Set(keyRects(physical).filter((k) => withNumpad || !k.numpad).map((k) => k.code))];
}

/* ------------------------------------------------------------------ */
/* Libellés des touches qui produisent un caractère, par disposition.  */
/* Une chaîne de 2 caractères = [haut (Maj), bas].                     */
/* ------------------------------------------------------------------ */

const DIGITS = Object.fromEntries('1234567890'.split('').map((d) => [`Digit${d}`, d]));
const LETTERS = Object.fromEntries([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((c) => [`Key${c}`, c]));

const US: Record<string, string> = {
  ...LETTERS,
  ...DIGITS,
  Backquote: '`',
  Minus: '-',
  Equal: '=',
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
};

const UK: Record<string, string> = { ...US, Backslash: '#', IntlBackslash: '\\' };

const FR: Record<string, string> = {
  ...LETTERS,
  KeyQ: 'A',
  KeyW: 'Z',
  KeyA: 'Q',
  KeyZ: 'W',
  KeyM: '?,',
  Backquote: '²',
  Digit1: '1&',
  Digit2: '2é',
  Digit3: '3"',
  Digit4: "4'",
  Digit5: '5(',
  Digit6: '6-',
  Digit7: '7è',
  Digit8: '8_',
  Digit9: '9ç',
  Digit0: '0à',
  Minus: '°)',
  Equal: '+=',
  BracketLeft: '¨^',
  BracketRight: '£$',
  Semicolon: 'M',
  Quote: '%ù',
  Backslash: 'µ*',
  Comma: '.;',
  Period: '/:',
  Slash: '§!',
  IntlBackslash: '><',
};

const DE: Record<string, string> = {
  ...LETTERS,
  ...DIGITS,
  KeyY: 'Z',
  KeyZ: 'Y',
  Backquote: '^',
  Minus: 'ß',
  Equal: '´',
  BracketLeft: 'Ü',
  BracketRight: '+',
  Semicolon: 'Ö',
  Quote: 'Ä',
  Backslash: '#',
  Comma: ',',
  Period: '.',
  Slash: '-',
  IntlBackslash: '<',
};

export const CHAR_LABELS: Record<LayoutId, Record<string, string>> = { us: US, uk: UK, fr: FR, de: DE };

/** Libellés des touches sans caractère (communs aux dispositions), fournis par strings.ts. */
export const SPECIAL_SYMBOLS: Record<string, string> = {
  Backspace: '⌫',
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  NumpadDivide: '/',
  NumpadMultiply: '*',
  NumpadSubtract: '−',
  NumpadAdd: '+',
  NumpadDecimal: '.',
  Space: '',
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, `F${i + 1}`])),
  ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`Numpad${i}`, String(i)])),
};

/**
 * Devine la disposition : d'abord la carte du système (API Keyboard, Chrome et Edge),
 * sinon la langue du navigateur.
 */
export function guessLayout(map: ReadonlyMap<string, string> | null, language: string): LayoutId {
  if (map && map.size > 0) {
    if (map.get('KeyQ') === 'a') return 'fr';
    if (map.get('KeyY') === 'z') return 'de';
    if (map.get('Backslash') === '#') return 'uk';
    return 'us';
  }
  const lang = language.toLowerCase();
  if (lang.startsWith('fr')) return 'fr';
  if (lang.startsWith('de')) return 'de';
  if (lang === 'en-gb' || lang === 'en-ie') return 'uk';
  return 'us';
}

export interface RenderLabels {
  /** Libellé des touches spéciales (Échap, Entrée…) dans la langue de la page. */
  names: Record<string, string>;
  layout: LayoutId;
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
}

export function keyLabel(code: string, labels: RenderLabels): string {
  return CHAR_LABELS[labels.layout][code] ?? labels.names[code] ?? SPECIAL_SYMBOLS[code] ?? code;
}

/** HTML du clavier (utilisé au build et dans le navigateur). Positions en % du conteneur. */
export function renderKeyboard(labels: RenderLabels, withNumpad: boolean): string {
  const width = withNumpad ? WIDTH_FULL : WIDTH_COMPACT;
  const rects = keyRects(PHYSICAL[labels.layout]).filter((k) => withNumpad || !k.numpad);
  const pct = (v: number, total: number) => `${((v / total) * 100).toFixed(4)}%`;
  const keys = rects.map((k) => {
    const label = keyLabel(k.code, labels);
    // Deux caractères sur une touche de caractère = [haut, bas] (ex. AZERTY « 1 & »).
    const isPair = CHAR_LABELS[labels.layout][k.code]?.length === 2;
    const inner = isPair
      ? `<span class="kb-top">${escapeHtml(label[0]!)}</span><span class="kb-bottom">${escapeHtml(label[1]!)}</span>`
      : `<span>${escapeHtml(label)}</span>`;
    const small = !isPair && label.length > 3 ? ' kb-small' : '';
    return `<div class="kb-key${small}" data-code="${k.code}" style="left:${pct(k.x, width)};top:${pct(k.y, HEIGHT)};width:${pct(k.w, width)};height:${pct(k.h, HEIGHT)}">${inner}</div>`;
  });
  // Dessin seulement : les compteurs et la liste des touches non testées disent la même chose en texte.
  return `<div class="kb-board" aria-hidden="true" style="aspect-ratio:${width} / ${HEIGHT}">${keys.join('')}</div>`;
}
