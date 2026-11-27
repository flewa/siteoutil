import { announce } from '~/lib/client/announce';
import { CHAR_LABELS, PHYSICAL, guessLayout, keyCodes, keyLabel, renderKeyboard, type LayoutId } from './layout';
import { EscapeExit, KeyTracker, describeKey, keyPosition } from './logic';
import { keyNames } from './strings';
import type { Locale } from '~/i18n/config';

const PREFS_KEY = 'keyboard-test-prefs';

/**
 * Hors de la zone de capture, on laisse le clavier faire défiler la page (Espace, flèches…) :
 * on ne bloque que les touches qui feraient perdre le test (F5 recharge…) ou ouvriraient un menu du navigateur.
 */
const PAGE_KEYS = new Set([
  'AltLeft', 'AltRight', 'ContextMenu', 'Quote', 'Slash',
  ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`),
]);

/** Éléments où le clavier doit garder son rôle normal (choisir une disposition, cocher, cliquer…). */
const CONTROL = 'input, select, textarea, button, summary, a[href]';

export function initKeyboardTest(root: HTMLElement): void {
  const locale = root.dataset.locale as Locale;
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const area = $('[data-kbt-area]');
  const layoutSelect = $<HTMLSelectElement>('select[name="layout"]');
  const numpadBox = $<HTMLInputElement>('input[name="numpad"]');
  const resetBtn = $<HTMLButtonElement>('[data-kbt-reset]');
  const status = $('[data-kbt-status]');
  const lastEmpty = $('[data-kbt-last-empty]');
  const lastGrid = $('[data-kbt-last]');
  const untestedList = $('[data-kbt-untested]');
  const untestedSummary = $('[data-kbt-untested-summary]');

  const mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const tracker = new KeyTracker();
  const escape = new EscapeExit();
  let layout: LayoutId = layoutSelect.value as LayoutId;
  // Touches du clavier rendu au build : valables dès le premier appui, avant la détection de la disposition.
  let codes: string[] = keyCodes(PHYSICAL[layout], numpadBox.checked);
  let finished = false;

  const names = () => keyNames(locale, { iso: PHYSICAL[layout] === 'iso', mac });
  /** Nom lisible d'une touche (pour la liste et les annonces). */
  const readable = (code: string) => {
    if (code === 'Space') return str.space!;
    const label = keyLabel(code, { layout, names: names() });
    // Touche à deux caractères (AZERTY « 1 & ») : on cite les deux.
    return CHAR_LABELS[layout][code]?.length === 2 ? `${label[0]} ${label[1]}` : label;
  };

  /* ---------------- Rendu ---------------- */
  const keyEls = (code: string) => area.querySelectorAll<HTMLElement>(`[data-code="${CSS.escape(code)}"]`);

  function paintKey(code: string) {
    for (const el of keyEls(code)) {
      el.classList.toggle('is-down', tracker.down.has(code));
      el.classList.toggle('is-tested', tracker.tested.has(code));
      el.classList.toggle('is-chatter', tracker.chatter.has(code));
    }
  }

  function updateStats() {
    const tested = tracker.testedAmong(codes);
    $('[data-stat="tested"]').textContent = `${tested} / ${codes.length}`;
    $('[data-stat="max"]').textContent = String(tracker.maxSimultaneous);
    $('[data-stat="chatter"]').textContent = String(tracker.chatter.size);
    const missing = codes.filter((c) => !tracker.tested.has(c));
    untestedSummary.textContent = fmt('untested', { count: missing.length });
    untestedList.innerHTML = '';
    if (missing.length === 0) {
      const li = document.createElement('li');
      li.textContent = str.untestedNone!;
      untestedList.append(li);
    }
    for (const code of missing) {
      const li = document.createElement('li');
      const c = document.createElement('code');
      c.textContent = code;
      li.append(`${readable(code)} `, c);
      untestedList.append(li);
    }
  }

  function renderBoard() {
    codes = keyCodes(PHYSICAL[layout], numpadBox.checked);
    area.innerHTML = renderKeyboard({ layout, names: names() }, numpadBox.checked);
    for (const code of codes) paintKey(code);
    updateStats();
  }

  /* ---------------- Préférences ---------------- */
  const savePrefs = () => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({ layout, numpad: numpadBox.checked }));
    } catch {}
  };

  async function initPrefs() {
    let saved: { layout?: LayoutId; numpad?: boolean } | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null');
    } catch {}
    if (saved?.layout && PHYSICAL[saved.layout]) {
      layout = saved.layout;
    } else {
      let map: ReadonlyMap<string, string> | null = null;
      try {
        const kb = (navigator as Navigator & { keyboard?: { getLayoutMap(): Promise<ReadonlyMap<string, string>> } }).keyboard;
        map = kb ? await kb.getLayoutMap() : null;
      } catch {}
      layout = guessLayout(map, navigator.language || locale);
    }
    layoutSelect.value = layout;
    // Sur un écran étroit, le pavé numérique rend le clavier illisible : masqué par défaut.
    numpadBox.checked = saved?.numpad ?? area.clientWidth >= 640;
    renderBoard();
  }

  /* ---------------- Clavier ---------------- */
  function showLast(e: KeyboardEvent) {
    lastEmpty.hidden = true;
    lastGrid.hidden = false;
    $('[data-last="key"]').textContent = describeKey(e.key, { space: str.space!, dead: str.dead! });
    $('[data-last="code"]').textContent = e.code || '—';
    $('[data-last="position"]').textContent = str[`pos.${keyPosition(e.location)}`]!;
  }

  function onKeydown(e: KeyboardEvent) {
    const target = e.target as Element;
    const inArea = document.activeElement === area;
    if (!inArea && target.closest?.(CONTROL)) return;

    if (inArea) {
      // Dans la zone, on capte tout (Tab compris). 3 × Échap pour en sortir.
      e.preventDefault();
      if (e.code === 'Escape' && !e.repeat && escape.press(e.timeStamp)) {
        resetBtn.focus();
      } else if (e.code !== 'Escape') {
        escape.clear();
      }
    } else if (PAGE_KEYS.has(e.code)) {
      e.preventDefault();
    }

    showLast(e);
    if (!e.code) return;
    const res = tracker.keydown(e.code, e.timeStamp, e.repeat);
    paintKey(e.code);
    if (res.chatterMs !== null) status.textContent = fmt('chatterMsg', { key: readable(e.code), ms: res.chatterMs });
    if (res.firstTime || res.chatterMs !== null) updateStats();
    if (res.firstTime && codes.includes(e.code)) {
      const tested = tracker.testedAmong(codes);
      if (tested === codes.length && !finished) {
        finished = true;
        status.textContent = fmt('allDone', { count: codes.length });
        announce(status.textContent);
      } else {
        announce(fmt('announceKey', { key: readable(e.code), tested, total: codes.length }));
      }
    }
  }

  function onKeyup(e: KeyboardEvent) {
    const inArea = document.activeElement === area;
    const inControl = !inArea && Boolean((e.target as Element).closest?.(CONTROL));
    // Empêche Alt / F10 d'ouvrir le menu du navigateur au relâchement.
    if (!inControl && (inArea || PAGE_KEYS.has(e.code))) e.preventDefault();
    if (!e.code) return;
    // Tab appuyé sur la page déplace le focus sur un lien avant d'être relâché : on traite quand même son relâchement.
    if (inControl && !tracker.down.has(e.code)) return;
    const wasTested = tracker.tested.has(e.code);
    tracker.keyup(e.code, e.timeStamp);
    paintKey(e.code);
    if (!wasTested) updateStats();
  }

  window.addEventListener('keydown', onKeydown);
  window.addEventListener('keyup', onKeyup);
  window.addEventListener('blur', () => {
    for (const code of tracker.releaseAll()) paintKey(code);
  });
  area.addEventListener('pointerdown', () => area.focus());

  layoutSelect.addEventListener('change', () => {
    layout = layoutSelect.value as LayoutId;
    finished = false;
    renderBoard();
    savePrefs();
  });
  numpadBox.addEventListener('change', () => {
    finished = false;
    renderBoard();
    savePrefs();
  });
  resetBtn.addEventListener('click', () => {
    tracker.reset();
    escape.clear();
    finished = false;
    lastEmpty.hidden = false;
    lastGrid.hidden = true;
    status.textContent = str.start!;
    renderBoard();
    announce(str.resetDone!);
  });

  void initPrefs();
}
