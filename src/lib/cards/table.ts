/**
 * Table de solitaire commune (FreeCell, Spider) : dessin des piles et des cartes, et les trois façons de jouer :
 * glisser-déposer, toucher la carte puis la pile d'arrivée, ou clavier (piles nommées pour les lecteurs d'écran).
 * Les règles restent dans chaque jeu, via l'interface TableRules.
 */
import { announce } from '~/lib/client/announce';
import { cardName, isRed, rankLabel, SUIT_SYMBOL, type Card, type Lang } from './cards';

export interface PileSpec {
  id: string;
  /** Nom parlé de la pile : « Colonne 3 », « Case libre 1 ». */
  label: string;
  row: 'top' | 'main';
  /** Cartes en éventail (colonnes) ou empilées (cases, fondations, talon). */
  fan: boolean;
  cards: Card[];
  /** Signe affiché quand la pile est vide (♥ pour une fondation). */
  placeholder?: string;
}

export interface TableRules {
  piles(): PileSpec[];
  canPick(pile: string, index: number): boolean;
  /** Applique le déplacement s'il est permis. */
  move(pile: string, index: number, to: string): boolean;
  /** Double-clic ou double toucher : meilleure destination automatique. */
  autoMove(pile: string, index: number): boolean;
  /** Clic sur une pile qui n'a pas de carte à prendre (talon du Spider). */
  activate?(pile: string): boolean;
}

export interface TableText {
  card: string; // « {n} carte »
  cards: string; // « {n} cartes »
  empty: string;
  faceDown: string; // « {n} faces cachées »
  holding: string; // « Vous tenez {card}{more}. Choisissez une pile et appuyez sur Entrée. »
  more: string; // « et {n} carte(s) dessus »
  placed: string; // « Posé sur {pile}. »
  cannot: string; // « Impossible de poser {card} sur {pile}. »
  released: string;
}

const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{(\w+)\}/g, (_, k: string) => String(v[k] ?? ''));

export class CardTable {
  private piles: PileSpec[] = [];
  private pileEls = new Map<string, HTMLElement>();
  private focusPile = '';
  /** Profondeur choisie au clavier dans la pile qui a le focus (index de carte). */
  private cursor = new Map<string, number>();
  private held: { pile: string; index: number } | null = null;
  private drag: { pile: string; index: number; x: number; y: number; id: number; float: HTMLElement | null } | null = null;
  private lastTap = { pile: '', index: -1, at: 0 };
  private plural: Intl.PluralRules;

  constructor(
    private root: HTMLElement,
    private rules: TableRules,
    private lang: Lang,
    private text: TableText,
    private columns: number,
    /** Appelé après chaque changement (score, messages du jeu…). */
    private onChange: () => void,
  ) {
    this.plural = new Intl.PluralRules(lang);
    root.addEventListener('pointerdown', (e) => this.pointerDown(e));
    root.addEventListener('pointermove', (e) => this.pointerMove(e));
    root.addEventListener('pointerup', (e) => this.pointerUp(e));
    root.addEventListener('pointercancel', () => this.cancelDrag());
    root.addEventListener('keydown', (e) => this.keyDown(e));
    new ResizeObserver(() => this.size()).observe(root);
  }

  /* ---------------- Dessin ---------------- */

  refresh() {
    this.piles = this.rules.piles();
    if (this.held && !this.rules.canPick(this.held.pile, this.held.index)) this.held = null;
    const rows = { top: this.root.querySelector<HTMLElement>('[data-ct-top]')!, main: this.root.querySelector<HTMLElement>('[data-ct-main]')! };
    const seen = new Set<string>();
    for (const pile of this.piles) {
      seen.add(pile.id);
      let el = this.pileEls.get(pile.id);
      if (!el) {
        el = document.createElement('div');
        el.className = `ct-pile ${pile.fan ? 'is-fan' : 'is-stack'}`;
        el.dataset.pile = pile.id;
        el.setAttribute('role', 'button');
        el.tabIndex = -1;
        rows[pile.row].append(el);
        this.pileEls.set(pile.id, el);
      }
      this.drawPile(el, pile);
    }
    for (const [id, el] of this.pileEls) {
      if (!seen.has(id)) {
        el.remove();
        this.pileEls.delete(id);
      }
    }
    if (!this.pileEls.has(this.focusPile)) this.focusPile = this.piles.find((p) => p.row === 'main')?.id ?? this.piles[0]?.id ?? '';
    for (const [id, el] of this.pileEls) el.tabIndex = id === this.focusPile ? 0 : -1;
    this.size();
    this.onChange();
  }

  private drawPile(el: HTMLElement, pile: PileSpec) {
    const cards = pile.cards;
    const cursor = this.cursorOf(pile);
    el.classList.toggle('is-empty', cards.length === 0);
    el.dataset.placeholder = pile.placeholder ?? '';
    el.replaceChildren(
      ...cards.map((card, i) => {
        const c = document.createElement('div');
        c.className = `ct-card ${card.faceUp ? (isRed(card) ? 'is-red' : 'is-black') : 'is-down'}`;
        c.dataset.index = String(i);
        c.setAttribute('aria-hidden', 'true');
        if (card.faceUp) {
          const corner = document.createElement('span');
          corner.className = 'corner';
          // Dessin en contenu CSS : le nom parlé de la pile (aria-label) reste seul pour les lecteurs d'écran.
          corner.dataset.t = `${rankLabel(card.rank, this.lang)}${SUIT_SYMBOL[card.suit]}`;
          const big = document.createElement('span');
          big.className = 'big';
          big.dataset.t = SUIT_SYMBOL[card.suit];
          c.append(corner, big);
        }
        const heldHere = this.held?.pile === pile.id && i >= this.held.index;
        c.classList.toggle('is-held', heldHere);
        c.classList.toggle('is-cursor', pile.id === this.focusPile && i === cursor && !this.held);
        return c;
      }),
    );
    el.setAttribute('aria-label', this.describe(pile));
    el.setAttribute('aria-pressed', String(this.held?.pile === pile.id));
  }

  /** Description parlée d'une pile : nom, nombre de cartes, cartes visibles, carte choisie au clavier. */
  private describe(pile: PileSpec): string {
    if (pile.cards.length === 0) return `${pile.label}, ${this.text.empty}`;
    const down = pile.cards.filter((c) => !c.faceUp).length;
    const up = pile.cards.filter((c) => c.faceUp).map((c) => cardName(c, this.lang));
    const parts = [pile.label, fill(this.plural.select(pile.cards.length) === 'one' ? this.text.card : this.text.cards, { n: pile.cards.length })];
    if (down) parts.push(fill(this.text.faceDown, { n: down }));
    if (pile.fan) parts.push(up.join(', '));
    else if (up.length) parts.push(up[up.length - 1]!);
    return parts.join(', ');
  }

  /** Taille des cartes selon la largeur, et resserrement des colonnes trop longues. */
  private size() {
    const width = this.root.clientWidth;
    const gap = Math.max(3, Math.min(10, width / 90));
    // La table a une marge intérieure d'un écart de chaque côté.
    const cw = Math.min(96, (width - gap * 2 - gap * (this.columns - 1)) / this.columns);
    this.root.style.setProperty('--cw', `${cw}px`);
    this.root.style.setProperty('--gap', `${gap}px`);
    const maxColumnHeight = Math.max(cw * 4, window.innerHeight * 0.66);
    for (const [id, el] of this.pileEls) {
      const pile = this.piles.find((p) => p.id === id);
      if (!pile?.fan) continue;
      const up = pile.cards.filter((c) => c.faceUp).length;
      const down = pile.cards.length - up;
      const normal = (up - 1) * cw * 0.34 + down * cw * 0.16 + cw * 1.4;
      const squeeze = normal > maxColumnHeight ? (maxColumnHeight - cw * 1.4) / ((up - 1) * cw * 0.34 + down * cw * 0.16) : 1;
      let top = 0;
      el.querySelectorAll<HTMLElement>('.ct-card').forEach((c, i) => {
        c.style.top = `${top}px`;
        top += (pile.cards[i]!.faceUp ? cw * 0.34 : cw * 0.16) * Math.min(1, squeeze);
      });
      el.style.height = `${Math.max(cw * 1.4, top - (pile.cards.length ? (pile.cards[pile.cards.length - 1]!.faceUp ? cw * 0.34 : cw * 0.16) * Math.min(1, squeeze) : 0) + cw * 1.4)}px`;
    }
  }

  private cursorOf(pile: PileSpec): number {
    const saved = this.cursor.get(pile.id);
    if (saved !== undefined && saved < pile.cards.length && this.rules.canPick(pile.id, saved)) return saved;
    return pile.cards.length - 1;
  }

  /* ---------------- Jouer ---------------- */

  private tryMove(to: string): boolean {
    if (!this.held) return false;
    const { pile, index } = this.held;
    const card = this.piles.find((p) => p.id === pile)?.cards[index];
    const target = this.piles.find((p) => p.id === to);
    this.held = null;
    if (pile !== to && this.rules.move(pile, index, to)) {
      this.refresh();
      if (target) announce(fill(this.text.placed, { pile: target.label }));
      return true;
    }
    this.refresh();
    if (card && target && pile !== to) announce(fill(this.text.cannot, { card: cardName(card, this.lang), pile: target.label }));
    return false;
  }

  private pick(pile: string, index: number) {
    const spec = this.piles.find((p) => p.id === pile)!;
    this.held = { pile, index };
    this.refresh();
    const extra = spec.cards.length - 1 - index;
    announce(fill(this.text.holding, { card: cardName(spec.cards[index]!, this.lang), more: extra ? fill(this.text.more, { n: extra }) : '' }));
  }

  private hit(e: PointerEvent | MouseEvent): { pile: string; index: number | null } | null {
    const pileEl = (e.target as HTMLElement).closest<HTMLElement>('.ct-pile');
    if (!pileEl || !this.root.contains(pileEl)) return null;
    const cardEl = (e.target as HTMLElement).closest<HTMLElement>('.ct-card');
    return { pile: pileEl.dataset.pile!, index: cardEl ? Number(cardEl.dataset.index) : null };
  }

  private pointerDown(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const h = this.hit(e);
    if (!h || h.index === null || !this.rules.canPick(h.pile, h.index) || this.held) return;
    this.drag = { pile: h.pile, index: h.index, x: e.clientX, y: e.clientY, id: e.pointerId, float: null };
  }

  private pointerMove(e: PointerEvent) {
    const d = this.drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.float) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return;
      // Le glisser commence : copie flottante des cartes saisies.
      const pileEl = this.pileEls.get(d.pile)!;
      const cards = [...pileEl.querySelectorAll<HTMLElement>('.ct-card')].slice(d.index);
      const first = cards[0]!.getBoundingClientRect();
      const float = document.createElement('div');
      float.className = 'ct-float';
      float.style.left = `${first.left}px`;
      float.style.top = `${first.top}px`;
      for (const c of cards) {
        const copy = c.cloneNode(true) as HTMLElement;
        copy.style.top = `${c.getBoundingClientRect().top - first.top}px`;
        float.append(copy);
        c.classList.add('is-dragging');
      }
      this.root.append(float);
      d.float = float;
      try {
        this.root.setPointerCapture(e.pointerId);
      } catch {
        /* pointeur relâché */
      }
    }
    d.float.style.transform = `translate(${e.clientX - d.x}px, ${e.clientY - d.y}px)`;
  }

  private pointerUp(e: PointerEvent) {
    const d = this.drag;
    this.drag = null;
    if (d?.float) {
      d.float.remove();
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.ct-pile');
      this.held = { pile: d.pile, index: d.index };
      if (under && this.root.contains(under) && under.dataset.pile !== d.pile) this.tryMove(under.dataset.pile!);
      else {
        this.held = null;
        this.refresh();
      }
      return;
    }
    this.tap(e);
  }

  private cancelDrag() {
    this.drag?.float?.remove();
    this.drag = null;
    this.refresh();
  }

  /** Toucher : double toucher = coup automatique ; sinon prendre, poser ou changer de carte. */
  private tap(e: PointerEvent) {
    const h = this.hit(e);
    if (!h) {
      if (this.held) {
        this.held = null;
        this.refresh();
      }
      return;
    }
    const now = performance.now();
    if (h.index !== null && h.pile === this.lastTap.pile && h.index === this.lastTap.index && now - this.lastTap.at < 350) {
      this.lastTap.at = 0;
      this.held = null;
      if (this.rules.autoMove(h.pile, h.index)) this.refresh();
      else this.refresh();
      return;
    }
    this.lastTap = { pile: h.pile, index: h.index ?? -1, at: now };
    this.focusPile = h.pile;
    if (this.held) {
      if (this.held.pile === h.pile) {
        this.held = null;
        this.refresh();
        return;
      }
      if (this.tryMove(h.pile)) return;
      // Pose impossible : si la carte touchée peut être prise, elle devient la nouvelle sélection.
      if (h.index !== null && this.rules.canPick(h.pile, h.index)) this.pick(h.pile, h.index);
      return;
    }
    if (h.index !== null && this.rules.canPick(h.pile, h.index)) this.pick(h.pile, h.index);
    else if (this.rules.activate?.(h.pile)) this.refresh();
  }

  private keyDown(e: KeyboardEvent) {
    const pileEl = (e.target as HTMLElement).closest<HTMLElement>('.ct-pile');
    if (!pileEl) return;
    const order = this.piles.map((p) => p.id);
    const id = pileEl.dataset.pile!;
    const pile = this.piles.find((p) => p.id === id)!;
    const go = (next: string) => {
      this.focusPile = next;
      this.refresh();
      this.pileEls.get(next)?.focus();
    };
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowLeft': {
        e.preventDefault();
        const i = order.indexOf(id) + (e.key === 'ArrowRight' ? 1 : -1);
        if (i >= 0 && i < order.length) go(order[i]!);
        return;
      }
      case 'ArrowUp':
      case 'ArrowDown': {
        if (!pile.fan || this.held) return;
        e.preventDefault();
        // Monter = prendre plus de cartes (une carte plus profonde), tant qu'elles forment une suite.
        const current = this.cursorOf(pile);
        const next = current + (e.key === 'ArrowUp' ? -1 : 1);
        if (next >= 0 && next < pile.cards.length && this.rules.canPick(id, next)) {
          this.cursor.set(id, next);
          this.refresh();
          this.pileEls.get(id)?.focus();
          announce(cardName(pile.cards[next]!, this.lang));
        }
        return;
      }
      case 'Enter':
      case ' ': {
        e.preventDefault();
        if (e.repeat) return;
        if (this.held) {
          if (this.held.pile === id) {
            this.held = null;
            this.refresh();
            announce(this.text.released);
          } else this.tryMove(id);
          this.pileEls.get(this.focusPile)?.focus();
          return;
        }
        const index = this.cursorOf(pile);
        if (index >= 0 && this.rules.canPick(id, index)) this.pick(id, index);
        else if (this.rules.activate?.(id)) this.refresh();
        this.pileEls.get(id)?.focus();
        return;
      }
      case 'Escape':
        if (!this.held) return;
        e.preventDefault();
        this.held = null;
        this.refresh();
        announce(this.text.released);
        return;
      default:
    }
  }
}
