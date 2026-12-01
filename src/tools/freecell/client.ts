import { SUIT_SYMBOL, SUITS } from '~/lib/cards/cards';
import { CardTable, type PileSpec, type TableText } from '~/lib/cards/table';
import { announce } from '~/lib/client/announce';
import { readStored, writeStored } from '~/lib/client/storage';
import { formatTime } from '~/lib/format-time';
import { MAX_DEAL, autoFoundation, bestTarget, canPick, dealCards, isWon, move, parseState, type PileRef, type State } from './logic';

const GAME_KEY = 'freecell:game';

const refOf = (id: string): PileRef => {
  const index = Number(id.slice(1));
  return id[0] === 'x' ? { kind: 'cell', index } : id[0] === 'f' ? { kind: 'foundation', index } : { kind: 'column', index };
};

function randomDeal(): number {
  return (crypto.getRandomValues(new Uint32Array(1))[0]! % MAX_DEAL) + 1;
}

export function initFreeCell(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const tableText = JSON.parse(root.dataset.tableText ?? '{}') as TableText;
  const lang = root.dataset.locale === 'fr' ? 'fr' : 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const nf = new Intl.NumberFormat(lang);
  const plural = new Intl.PluralRules(lang);
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const titleEl = $('[data-fc-title]');
  const movesEl = $('[data-fc-moves]');
  const timerEl = $('[data-fc-timer]');
  const message = $('[data-fc-message]');
  const undoBtn = $<HTMLButtonElement>('[data-fc-undo]');
  const dealInput = $<HTMLInputElement>('[data-fc-deal-input]');

  let state: State = dealCards(1);
  let history: State[] = [];
  let moves = 0;
  let elapsed = 0;
  let startedAt = 0;
  let running = false;

  const currentElapsed = () => elapsed + (running ? performance.now() - startedAt : 0);
  const startClock = () => {
    if (running || document.hidden || isWon(state)) return;
    running = true;
    startedAt = performance.now();
  };
  const stopClock = () => {
    if (!running) return;
    elapsed += performance.now() - startedAt;
    running = false;
  };
  setInterval(() => (timerEl.textContent = formatTime(currentElapsed())), 500);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopClock();
      save();
    } else if (moves > 0) startClock();
  });

  const save = () => writeStored(GAME_KEY, JSON.stringify({ state, moves, elapsed: Math.round(currentElapsed()), history: history.slice(-200) }));

  /** Après un coup du joueur : montée automatique des cartes sûres, historique, fin de partie. */
  function commit(next: State) {
    history.push(state);
    state = autoFoundation(next).state;
    moves++;
    startClock();
    if (isWon(state)) {
      stopClock();
      const text = fmt('won', { deal: nf.format(state.deal), moves, time: formatTime(elapsed) });
      message.textContent = text;
      announce(text);
    }
    save();
    return true;
  }

  const table = new CardTable(
    $('[data-ct]'),
    {
      piles(): PileSpec[] {
        return [
          ...state.cells.map((c, i): PileSpec => ({ id: `x${i}`, label: fmt('cell', { n: i + 1 }), row: 'top', fan: false, cards: c ? [c] : [] })),
          ...state.foundations.map((f, i): PileSpec => ({
            id: `f${i}`,
            label: fmt('foundation', { suit: str[`suit.${SUITS[i]}`]! }),
            row: 'top',
            fan: false,
            cards: f,
            placeholder: SUIT_SYMBOL[SUITS[i]!],
          })),
          ...state.columns.map((c, i): PileSpec => ({ id: `c${i}`, label: fmt('column', { n: i + 1 }), row: 'main', fan: true, cards: c })),
        ];
      },
      canPick: (pile, index) => !isWon(state) && canPick(state, refOf(pile), index),
      move(pile, index, to) {
        const next = move(state, refOf(pile), index, refOf(to));
        return next ? commit(next) : false;
      },
      autoMove(pile, index) {
        const target = bestTarget(state, refOf(pile), index);
        const next = target && move(state, refOf(pile), index, target);
        return next ? commit(next) : false;
      },
    },
    lang,
    tableText,
    8,
    () => {
      titleEl.textContent = fmt('title', { deal: nf.format(state.deal) });
      movesEl.textContent = fmt(`moves.${plural.select(moves) === 'one' ? 'one' : 'other'}`, { n: moves });
      undoBtn.disabled = history.length === 0;
    },
  );

  function start(deal: number) {
    stopClock();
    state = autoFoundation(dealCards(deal)).state;
    history = [];
    moves = 0;
    elapsed = 0;
    message.textContent = '';
    dealInput.value = String(deal);
    table.refresh();
    save();
  }

  undoBtn.addEventListener('click', () => {
    const previous = history.pop();
    if (!previous) return;
    state = previous;
    moves++;
    message.textContent = '';
    table.refresh();
    save();
  });
  $('[data-fc-new]').addEventListener('click', () => start(randomDeal()));
  $('[data-fc-restart]').addEventListener('click', () => start(state.deal));
  $('[data-fc-deal]').addEventListener('submit', (e) => {
    e.preventDefault();
    const n = Math.round(dealInput.valueAsNumber);
    const error = $('[data-fc-deal-error]');
    if (!Number.isFinite(n) || n < 1 || n > MAX_DEAL) {
      dealInput.setAttribute('aria-invalid', 'true');
      error.textContent = str.dealError!;
      dealInput.focus();
      return;
    }
    dealInput.removeAttribute('aria-invalid');
    error.textContent = '';
    start(n);
  });

  /* ---------------- Démarrage ---------------- */
  try {
    const saved = JSON.parse(readStored(GAME_KEY) ?? 'null') as { state?: unknown; moves?: unknown; elapsed?: unknown; history?: unknown } | null;
    const restored = saved ? parseState(saved.state) : null;
    if (restored) {
      state = restored;
      moves = typeof saved!.moves === 'number' ? saved!.moves : 0;
      elapsed = typeof saved!.elapsed === 'number' ? saved!.elapsed : 0;
      history = Array.isArray(saved!.history) ? saved!.history.map(parseState).filter((h): h is State => h !== null) : [];
      dealInput.value = String(state.deal);
      table.refresh();
      timerEl.textContent = formatTime(elapsed);
      if (isWon(state)) message.textContent = fmt('won', { deal: nf.format(state.deal), moves, time: formatTime(elapsed) });
      return;
    }
  } catch {
    /* partie illisible */
  }
  start(randomDeal());
}
