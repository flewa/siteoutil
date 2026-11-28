import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import {
  DEFAULT_DURATION,
  band,
  compareWord,
  computeStats,
  isDuration,
  isRightChar,
  parseBests,
  pickWords,
  sameWord,
  usableWords,
  type Duration,
  type TypedWord,
} from './logic';
import { WORDS, isWordLang, type WordLang } from './words';

const BESTS_KEY = 'typing:bests';
const SETTINGS_KEY = 'typing:settings';
const BATCH = 120;

/** ready : rien tapé ; running : chrono lancé ; done : temps écoulé, champ verrouillé. */
type State = 'ready' | 'running' | 'done';

export function initTypingTest(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const num = new Intl.NumberFormat(locale);
  const plurals = new Intl.PluralRules(locale);
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const langSelect = $<HTMLSelectElement>('[data-tt-lang]');
  const radios = [...root.querySelectorAll<HTMLInputElement>('input[name="tt-duration"]')];
  const accentsBox = $<HTMLInputElement>('[data-tt-accents]');
  const track = $('[data-tt-words]');
  const input = $<HTMLInputElement>('[data-tt-input]');
  const pasteMsg = $('[data-tt-paste]');
  const resultBox = $('[data-tt-result]');

  let state: State = 'ready';
  let lang: WordLang = isWordLang(locale) ? locale : 'en';
  let duration: Duration = DEFAULT_DURATION;
  let ignoreAccents = false;
  let words: string[] = [];
  let wordEls: HTMLElement[] = [];
  let index = 0;
  let done: TypedWord[] = [];
  let keystrokes = 0;
  let wrongKeystrokes = 0;
  let previous = '';
  let pasted = false;
  let startedAt = 0;
  let tick = 0;
  let endTimer = 0;

  const setText = (el: Element, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  const langName = (l: WordLang) => {
    const name = str[`lang.${l}`]!;
    // « en français », mais « in French ».
    return locale === 'fr' ? name.toLocaleLowerCase('fr') : name;
  };

  /* ---------------- Texte ---------------- */
  function addWords(count: number) {
    const fresh = pickWords(usableWords(WORDS[lang], ignoreAccents), count, Math.random);
    const frag = document.createDocumentFragment();
    for (const w of fresh) {
      const span = document.createElement('span');
      span.className = 'w';
      span.textContent = w;
      frag.append(span, ' ');
      wordEls.push(span);
    }
    words.push(...fresh);
    track.append(frag);
  }

  /** Lettres du mot en cours, colorées selon la saisie. */
  function renderCurrent(typed: string) {
    const el = wordEls[index];
    if (!el) return;
    const expected = words[index]!;
    const { states } = compareWord(expected, typed, ignoreAccents);
    const exp = [...expected];
    const typ = [...typed];
    const frag = document.createDocumentFragment();
    exp.forEach((ch, i) => {
      const c = document.createElement('span');
      c.className = i < states.length ? `c is-${states[i]}` : 'c';
      c.textContent = ch;
      frag.append(c);
    });
    for (let i = exp.length; i < typ.length; i++) {
      const c = document.createElement('span');
      c.className = 'c is-extra';
      c.textContent = typ[i]!;
      frag.append(c);
    }
    el.replaceChildren(frag);
  }

  /** Fait remonter le texte pour que la ligne du mot en cours soit la 2e (ou la 1re au début). */
  function scrollToCurrent() {
    const el = wordEls[index];
    if (!el) return;
    const line = el.offsetHeight || 1;
    const top = el.offsetTop;
    const shift = Math.max(0, top - line);
    track.style.transform = `translateY(${-shift}px)`;
  }

  function setCurrent(i: number) {
    wordEls[i - 1]?.classList.remove('is-current');
    index = i;
    if (index > words.length - 40) addWords(BATCH);
    wordEls[index]!.classList.add('is-current');
    renderCurrent('');
    scrollToCurrent();
  }

  /* ---------------- Saisie ---------------- */
  function commit(typed: string) {
    const expected = words[index]!;
    const el = wordEls[index]!;
    done.push({ expected, typed });
    const ok = sameWord(expected, typed, ignoreAccents);
    el.textContent = expected;
    el.classList.remove('is-current');
    el.classList.add('is-done');
    el.classList.toggle('is-wrong', !ok);
    setCurrent(index + 1);
  }

  /** Compte les caractères ajoutés depuis la dernière saisie, justes ou faux au moment de la frappe. */
  function countKeystrokes(value: string) {
    const before = [...previous];
    const after = [...value];
    if (after.length > before.length && value.startsWith(previous)) {
      for (let i = before.length; i < after.length; i++) {
        keystrokes += 1;
        if (!isRightChar(words[index]!, value, i, ignoreAccents)) wrongKeystrokes += 1;
      }
    }
    previous = value;
  }

  function onInput(e: Event) {
    if (state === 'done') return;
    // Touche morte en cours de composition (^, ¨…) : on attend la lettre finale.
    if ((e as InputEvent).isComposing) return;
    let value = input.value.normalize('NFC');
    if (state === 'ready' && value.trim() !== '') start();
    // Espace (ou plusieurs mots d'un coup sur mobile) : chaque morceau avant un espace valide un mot.
    while (/\s/.test(value)) {
      const cut = value.search(/\s/);
      const typed = value.slice(0, cut);
      value = value.slice(cut + 1).replace(/^\s+/, '');
      if (typed === '') continue;
      countKeystrokes(typed);
      commit(typed);
      previous = '';
    }
    if (input.value !== value) input.value = value;
    countKeystrokes(value);
    renderCurrent(value);
    if (state === 'running') renderLive();
  }

  input.addEventListener('input', onInput);
  input.addEventListener('compositionend', onInput);
  // Coller reste possible (outils d'assistance), mais le résultat ne devient pas un record.
  for (const type of ['paste', 'drop'] as const) {
    input.addEventListener(type, () => {
      if (state === 'done') return;
      pasted = true;
      setText(pasteMsg, str.pasteNoted!);
    });
  }
  // Échap relance depuis le champ, et depuis le bouton qui a le focus à la fin du test.
  const onEscape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    reset(true);
  };
  input.addEventListener('keydown', onEscape);
  $('[data-tt-restart]').addEventListener('keydown', onEscape);

  /* ---------------- Chrono ---------------- */
  function start() {
    state = 'running';
    root.dataset.state = state;
    startedAt = performance.now();
    tick = window.setInterval(renderLive, 200);
    endTimer = window.setTimeout(finish, duration * 1000);
  }

  function elapsed() {
    return Math.min(performance.now() - startedAt, duration * 1000);
  }

  function current(): TypedWord | null {
    return input.value ? { expected: words[index]!, typed: input.value.normalize('NFC') } : null;
  }

  function renderLive() {
    if (state !== 'running') return;
    const ms = elapsed();
    // Les premières secondes, quelques lettres donneraient des MPM absurdes : au moins 3 s au dénominateur.
    const s = computeStats(done, current(), Math.max(ms, 3000), keystrokes, wrongKeystrokes, ignoreAccents);
    setText($('[data-stat="time"]'), fmt('timeValue', { v: num.format(Math.ceil((duration * 1000 - ms) / 1000)) }));
    setText($('[data-stat="wpm"]'), num.format(s.wpm));
    setText($('[data-stat="accuracy"]'), fmt('percent', { v: s.accuracy }));
  }

  function finish() {
    if (state !== 'running') return;
    clearInterval(tick);
    state = 'done';
    root.dataset.state = state;
    input.readOnly = true;
    const s = computeStats(done, current(), duration * 1000, keystrokes, wrongKeystrokes, ignoreAccents);
    setText($('[data-stat="time"]'), fmt('timeValue', { v: 0 }));
    setText($('[data-stat="wpm"]'), num.format(s.wpm));
    setText($('[data-stat="accuracy"]'), fmt('percent', { v: s.accuracy }));

    const total = s.correctWords + s.wrongWords.length;
    const title = fmt(`resultTitle.${plurals.select(s.wpm) === 'one' ? 'one' : 'other'}`, { wpm: num.format(s.wpm) });
    setText($('[data-tt-score]'), title);
    setText($('[data-tt-band]'), str[`band.${band(s.wpm)}`]!);
    setText($('[data-tt-raw]'), fmt('wpmValue', { v: num.format(s.raw) }));
    setText($('[data-tt-cpm]'), num.format(s.cpm));
    setText($('[data-tt-accuracy]'), fmt('percent', { v: s.accuracy }));
    setText($('[data-tt-words-ok]'), fmt('wordsValue', { ok: s.correctWords, total }));
    setText($('[data-tt-best]'), pasted ? str.pasteNoted! : updateBest(s.wpm));

    const missed = $('[data-tt-missed]');
    missed.replaceChildren(
      ...s.wrongWords.slice(0, 20).map((w) => {
        const li = document.createElement('li');
        // Gabarit traduit, mots dans la langue du texte.
        const [before, middle, after] = str.missedItem!.split(/\{expected\}|\{typed\}/);
        const word = (text: string) => Object.assign(document.createElement('span'), { lang, textContent: text });
        li.append(before ?? '', word(w.expected), middle ?? '', word(w.typed), after ?? '');
        return li;
      }),
    );
    $('[data-tt-missed-box]').hidden = s.wrongWords.length === 0;
    resultBox.hidden = false;
    announce(fmt('announceDone', { result: title, accuracy: fmt('percent', { v: s.accuracy }) }));
    // Le champ est verrouillé : le focus passe au bouton qui relance, Entrée suffit pour rejouer.
    $<HTMLButtonElement>('[data-tt-restart]').focus();
  }

  function updateBest(wpm: number): string {
    const bests = parseBests(readStored(BESTS_KEY));
    const key = `${lang}-${duration}`;
    const vars = { lang: langName(lang), seconds: fmt('duration.long', { n: duration }) };
    const previousBest = bests[key];
    if (wpm <= 0) return previousBest ? fmt('best.kept', { ...vars, wpm: num.format(previousBest) }) : '';
    if (previousBest === undefined || wpm > previousBest) {
      bests[key] = wpm;
      writeStored(BESTS_KEY, JSON.stringify(bests));
      return fmt(previousBest === undefined ? 'best.first' : 'best.new', vars);
    }
    return fmt('best.kept', { ...vars, wpm: num.format(previousBest) });
  }

  /* ---------------- Remise à zéro ---------------- */
  function reset(focus: boolean) {
    clearInterval(tick);
    clearTimeout(endTimer);
    state = 'ready';
    root.dataset.state = state;
    words = [];
    wordEls = [];
    done = [];
    keystrokes = 0;
    wrongKeystrokes = 0;
    previous = '';
    pasted = false;
    track.replaceChildren();
    track.style.transform = '';
    // Le texte peut être dans une autre langue que la page : les lecteurs d'écran doivent changer de voix.
    track.lang = lang;
    addWords(BATCH);
    index = 0;
    setCurrent(0);
    input.value = '';
    input.readOnly = false;
    setText(pasteMsg, '');
    resultBox.hidden = true;
    setText($('[data-stat="time"]'), fmt('timeValue', { v: num.format(duration) }));
    setText($('[data-stat="wpm"]'), '0');
    setText($('[data-stat="accuracy"]'), fmt('percent', { v: 100 }));
    if (focus) input.focus();
  }

  function saveSettings() {
    writeStored(SETTINGS_KEY, JSON.stringify({ lang, duration, ignoreAccents }));
  }

  $('[data-tt-restart]').addEventListener('click', () => reset(true));
  langSelect.addEventListener('change', () => {
    if (!isWordLang(langSelect.value)) return;
    lang = langSelect.value;
    saveSettings();
    reset(false);
  });
  for (const radio of radios) {
    radio.addEventListener('change', () => {
      const d = Number(radio.value);
      if (!radio.checked || !isDuration(d)) return;
      duration = d;
      saveSettings();
      reset(false);
    });
  }
  accentsBox.addEventListener('change', () => {
    ignoreAccents = accentsBox.checked;
    saveSettings();
    reset(false);
  });

  // Le texte se replace si la largeur change (rotation d'un téléphone, fenêtre redimensionnée).
  new ResizeObserver(() => scrollToCurrent()).observe(track);

  /* ---------------- Démarrage ---------------- */
  try {
    const saved = JSON.parse(readStored(SETTINGS_KEY) ?? 'null') as { lang?: unknown; duration?: unknown; ignoreAccents?: unknown } | null;
    if (saved) {
      if (isWordLang(saved.lang)) lang = saved.lang;
      if (isDuration(saved.duration)) duration = saved.duration;
      ignoreAccents = saved.ignoreAccents === true;
    }
  } catch {
    /* réglages illisibles : valeurs par défaut */
  }
  langSelect.value = lang;
  for (const radio of radios) radio.checked = Number(radio.value) === duration;
  accentsBox.checked = ignoreAccents;
  reset(false);
}
