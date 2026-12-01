import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import {
  FALLBACK_LABELS,
  KEY_OFFSETS,
  MAX_MIDI,
  MIN_MIDI,
  SONGS,
  SONG_NOTES,
  isBlack,
  keysFrom,
  noteName,
  shortName,
  spokenName,
  stepWhite,
  type Song,
} from './notes';
import { PianoSynth } from './synth';

const SETTINGS_KEY = 'virtual-piano:settings';
type Labels = 'notes' | 'keys' | 'none';

/** Les touches de l'ordinateur ne jouent pas quand on écrit ou qu'on manipule un réglage. */
const isFormField = (el: Element | null) => !!el && (el.matches('input, select, textarea, [contenteditable]') || el.closest('[contenteditable]') !== null);

export function initPiano(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const lang = root.dataset.locale === 'fr' ? 'fr' : 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const keysEl = $('[data-pn-keys]');
  const rangeEl = $('[data-pn-range]');
  const sustainBtn = $<HTMLButtonElement>('[data-pn-sustain]');
  const songSel = $<HTMLSelectElement>('[data-pn-song]');
  const lesson = $('[data-pn-lesson]');
  const nextEl = $('[data-pn-next]');
  const progressEl = $('[data-pn-progress]');
  const labelsSel = $<HTMLSelectElement>('[data-pn-labels]');
  const volume = $<HTMLInputElement>('[data-pn-volume]');
  const errorEl = $('[data-pn-error]');

  const synth = new PianoSynth();

  /* ---------------- Réglages ---------------- */
  let labels: Labels = 'notes';
  try {
    const saved = JSON.parse(readStored(SETTINGS_KEY) ?? 'null') as { labels?: unknown; volume?: unknown } | null;
    if (saved?.labels === 'notes' || saved?.labels === 'keys' || saved?.labels === 'none') labels = saved.labels;
    if (typeof saved?.volume === 'number') volume.value = String(Math.min(100, Math.max(0, saved.volume)));
  } catch {
    /* valeurs par défaut */
  }
  labelsSel.value = labels;
  synth.setVolume(Number(volume.value) / 100);
  const save = () => writeStored(SETTINGS_KEY, JSON.stringify({ labels, volume: Number(volume.value) }));

  /* ---------------- Lettres du clavier ---------------- */
  // Lettres réelles de la disposition (AZERTY, QWERTZ…) quand le navigateur les donne, sinon celles de la langue de la page.
  let letterOf: Record<string, string> = { ...FALLBACK_LABELS[lang] };
  const nav = navigator as Navigator & { keyboard?: { getLayoutMap?: () => Promise<Map<string, string>> } };
  nav.keyboard
    ?.getLayoutMap?.()
    .then((map) => {
      const real: Record<string, string> = {};
      for (const code of Object.keys(KEY_OFFSETS)) {
        const ch = map.get(code);
        if (ch) real[code] = ch.toUpperCase();
      }
      if (Object.keys(real).length === Object.keys(KEY_OFFSETS).length) {
        letterOf = real;
        render();
      }
    })
    .catch(() => undefined);

  /* ---------------- Clavier affiché ---------------- */
  let whiteCount = 8;
  let firstWhite = 60;
  let keys: number[] = [];
  let buttons = new Map<number, HTMLButtonElement>();
  let focusMidi = 60;
  const down = new Map<string, number>(); // source (pointeur, touche) → note
  /**
   * Do de base du clavier d'ordinateur (il joue un peu plus d'une octave) : le do situé une quarte sous le milieu du
   * clavier affiché, pour que les touches de l'ordinateur tombent au centre (do 3 / C4 sur un grand écran).
   */
  const baseC = () => {
    const whites = keys.filter((m) => !isBlack(m));
    const middle = (whites[Math.floor(whites.length / 2)] ?? firstWhite) - 5;
    return middle - (middle % 12);
  };

  function layout() {
    const width = keysEl.clientWidth || root.clientWidth;
    const next = Math.max(7, Math.min(21, Math.floor(width / 40)));
    if (next !== whiteCount || keys.length === 0) {
      whiteCount = next;
      // Assez de place : on commence au do 3 (anglais : C3), sinon au do du milieu.
      if (keys.length === 0) firstWhite = whiteCount >= 15 ? 48 : 60;
      clampView();
      render();
    }
  }

  function clampView() {
    let last = keysFrom(firstWhite, whiteCount).at(-1)!;
    while (last > MAX_MIDI && firstWhite > MIN_MIDI) {
      firstWhite = stepWhite(firstWhite, -1);
      last = keysFrom(firstWhite, whiteCount).at(-1)!;
    }
    if (firstWhite < MIN_MIDI) firstWhite = MIN_MIDI;
  }

  function letterFor(midi: number): string {
    const offset = midi - baseC();
    const code = Object.keys(KEY_OFFSETS).find((c) => KEY_OFFSETS[c] === offset);
    return code ? (letterOf[code] ?? '') : '';
  }

  function render() {
    keys = keysFrom(firstWhite, whiteCount);
    const whites = keys.filter((m) => !isBlack(m)).length;
    keysEl.style.setProperty('--white', String(whites));
    buttons = new Map();
    let whiteIndex = 0;
    const els = keys.map((midi) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `pn-key ${isBlack(midi) ? 'is-black' : 'is-white'}`;
      b.dataset.midi = String(midi);
      b.tabIndex = -1;
      b.setAttribute('aria-label', spokenName(midi, lang));
      if (isBlack(midi)) b.style.setProperty('--at', String(whiteIndex));
      else whiteIndex++;
      if (labels !== 'none') {
        const text = labels === 'notes' ? shortName(midi, lang) : letterFor(midi);
        if (text) {
          const span = document.createElement('span');
          span.className = labels === 'keys' ? 'letter' : 'name';
          span.setAttribute('aria-hidden', 'true');
          span.textContent = text;
          b.append(span);
        }
      }
      buttons.set(midi, b);
      return b;
    });
    keysEl.replaceChildren(...els);
    if (!buttons.has(focusMidi)) focusMidi = keys.find((m) => !isBlack(m))!;
    buttons.get(focusMidi)!.tabIndex = 0;
    rangeEl.textContent = fmt('range', { from: noteName(keys[0]!, lang), to: noteName(keys.at(-1)!, lang) });
    for (const midi of new Set(down.values())) buttons.get(midi)?.classList.add('is-down');
    markNext();
  }

  new ResizeObserver(() => layout()).observe(keysEl);

  function shiftOctave(dir: 1 | -1) {
    const target = firstWhite + dir * 12;
    if (target < MIN_MIDI || keysFrom(target, whiteCount).at(-1)! > MAX_MIDI) return;
    firstWhite = target;
    render();
  }
  $('[data-pn-down]').addEventListener('click', () => shiftOctave(-1));
  $('[data-pn-up]').addEventListener('click', () => shiftOctave(1));

  /* ---------------- Jouer ---------------- */
  function press(source: string, midi: number) {
    if (midi < MIN_MIDI || midi > MAX_MIDI) return;
    const before = down.get(source);
    if (before === midi) return;
    if (before !== undefined) release(source);
    if (!synth.ready()) {
      errorEl.textContent = str.noAudio!;
      return;
    }
    down.set(source, midi);
    synth.noteOn(midi);
    buttons.get(midi)?.classList.add('is-down');
    advanceSong(midi);
  }

  function release(source: string) {
    const midi = down.get(source);
    if (midi === undefined) return;
    down.delete(source);
    if ([...down.values()].includes(midi)) return;
    synth.noteOff(midi);
    buttons.get(midi)?.classList.remove('is-down');
  }

  const keyAt = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('.pn-key');
    return el && keysEl.contains(el) ? Number(el.dataset.midi) : null;
  };

  keysEl.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const midi = keyAt(e.clientX, e.clientY);
    if (midi === null) return;
    e.preventDefault();
    try {
      keysEl.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur déjà relâché */
    }
    press(`p${e.pointerId}`, midi);
  });
  // Glisser d'une touche à l'autre joue chaque touche traversée (glissando).
  keysEl.addEventListener('pointermove', (e) => {
    const source = `p${e.pointerId}`;
    if (!down.has(source)) return;
    const midi = keyAt(e.clientX, e.clientY);
    if (midi !== null) press(source, midi);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    keysEl.addEventListener(type, (e) => release(`p${(e as PointerEvent).pointerId}`));
  }

  // Activation par une technologie d'assistance (clic sans pointeur) : note courte.
  keysEl.addEventListener('click', (e) => {
    if (e.detail !== 0) return;
    const midi = Number((e.target as HTMLElement).closest<HTMLElement>('.pn-key')?.dataset.midi);
    if (!Number.isFinite(midi)) return;
    press('a11y', midi);
    setTimeout(() => release('a11y'), 400);
  });

  /* ---------------- Clavier de l'ordinateur ---------------- */
  function setSustain(on: boolean) {
    synth.setSustain(on);
    sustainBtn.setAttribute('aria-pressed', String(on));
  }
  sustainBtn.addEventListener('click', () => setSustain(sustainBtn.getAttribute('aria-pressed') !== 'true'));

  function focusKey(midi: number) {
    const b = buttons.get(midi);
    if (!b) return;
    buttons.get(focusMidi)!.tabIndex = -1;
    focusMidi = midi;
    b.tabIndex = 0;
    b.focus();
  }

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = document.activeElement;
    const onKey = !!target?.closest('.pn-key') && keysEl.contains(target);
    if (e.code === 'Space') {
      if (isFormField(target) || (target?.matches('button, a') && !onKey)) return;
      e.preventDefault();
      if (!e.repeat) setSustain(true);
      return;
    }
    if (onKey) {
      const i = keys.indexOf(focusMidi);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const next = keys[i + (e.key === 'ArrowRight' ? 1 : -1)];
        if (next !== undefined) focusKey(next);
        return;
      }
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        focusKey(e.key === 'Home' ? keys[0]! : keys.at(-1)!);
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) press('enter', focusMidi);
        return;
      }
    }
    if (isFormField(target) || e.repeat) return;
    const offset = KEY_OFFSETS[e.code];
    if (offset === undefined) return;
    e.preventDefault();
    press(`k${e.code}`, baseC() + offset);
  });

  document.addEventListener('keyup', (e) => {
    if (e.code === 'Space') {
      // Empêche le bouton qui a le focus d'être « cliqué » au relâchement d'Espace.
      if (document.activeElement?.closest('.pn-key')) e.preventDefault();
      if (sustainBtn.getAttribute('aria-pressed') === 'true' && !e.repeat) setSustain(false);
      return;
    }
    if (e.key === 'Enter') release('enter');
    if (KEY_OFFSETS[e.code] !== undefined) release(`k${e.code}`);
  });

  // Fenêtre qui perd le focus : on relâche tout pour ne pas laisser de note bloquée.
  window.addEventListener('blur', () => {
    for (const source of [...down.keys()]) release(source);
    setSustain(false);
  });

  /* ---------------- Mode chanson ---------------- */
  let song: Song | null = null;
  let step = 0;

  function markNext() {
    for (const b of buttons.values()) b.classList.remove('is-next');
    if (!song || step >= SONG_NOTES[song].length) return;
    buttons.get(SONG_NOTES[song][step]!)?.classList.add('is-next');
  }

  function showLesson() {
    lesson.hidden = !song;
    if (!song) return;
    const notes = SONG_NOTES[song];
    if (step >= notes.length) {
      nextEl.textContent = fmt('songDone', { song: str[`song.${song}`]! });
      progressEl.textContent = '';
    } else {
      const midi = notes[step]!;
      const letter = letterFor(midi);
      nextEl.textContent = fmt('next', { note: `${noteName(midi, lang)}${letter ? ` (${letter})` : ''}` });
      progressEl.textContent = fmt('progress', { n: step + 1, total: notes.length });
      // La note attendue doit être visible : on décale le clavier si besoin.
      if (!buttons.has(midi)) {
        const low = Math.min(...notes);
        firstWhite = isBlack(low) ? low - 1 : low;
        clampView();
        if (!keysFrom(firstWhite, whiteCount).includes(midi)) firstWhite = isBlack(midi) ? midi - 1 : midi;
        clampView();
        render();
      }
    }
    markNext();
  }

  function advanceSong(midi: number) {
    if (!song) return;
    const notes = SONG_NOTES[song];
    if (step >= notes.length || notes[step] !== midi) return;
    step++;
    showLesson();
    if (step >= notes.length) announce(nextEl.textContent ?? '');
  }

  songSel.addEventListener('change', () => {
    song = (SONGS as readonly string[]).includes(songSel.value) ? (songSel.value as Song) : null;
    step = 0;
    // Toute la chanson à l'écran quand elle y tient : on n'a plus à décaler le clavier en jouant.
    if (song) {
      const notes = SONG_NOTES[song];
      const low = Math.min(...notes);
      const high = Math.max(...notes);
      if (!(buttons.has(low) && buttons.has(high)) && keysFrom(low, whiteCount).includes(high)) {
        firstWhite = low;
        clampView();
        render();
      }
    }
    showLesson();
  });
  $('[data-pn-restart]').addEventListener('click', () => {
    step = 0;
    showLesson();
  });

  /* ---------------- Réglages ---------------- */
  labelsSel.addEventListener('change', () => {
    const v = labelsSel.value;
    if (v === 'notes' || v === 'keys' || v === 'none') labels = v;
    save();
    render();
  });
  volume.addEventListener('input', () => {
    synth.setVolume(Number(volume.value) / 100);
    save();
  });

  layout();
}
