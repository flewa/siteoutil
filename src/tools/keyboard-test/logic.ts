/**
 * Suivi des touches, sans DOM : enfoncées, testées, maximum simultané, doubles frappes suspectes.
 * Les temps sont passés en argument (event.timeStamp) pour rester testables.
 */

/** Un second appui moins de 60 ms après le relâchement est trop rapide pour un doigt : rebond probable. */
export const CHATTER_MS = 60;

export interface KeydownResult {
  /** La touche vient d'être testée pour la première fois. */
  firstTime: boolean;
  /** Écart en ms si l'appui ressemble à une double frappe. */
  chatterMs: number | null;
}

export class KeyTracker {
  readonly down = new Set<string>();
  readonly tested = new Set<string>();
  /** Plus petit écart observé par touche suspecte. */
  readonly chatter = new Map<string, number>();
  maxSimultaneous = 0;
  private lastUp = new Map<string, number>();

  keydown(code: string, time: number, repeat = false): KeydownResult {
    // Touche maintenue : le système répète l'événement, ce n'est pas un nouvel appui.
    if (repeat || this.down.has(code)) return { firstTime: false, chatterMs: null };
    this.down.add(code);
    this.maxSimultaneous = Math.max(this.maxSimultaneous, this.down.size);

    const firstTime = !this.tested.has(code);
    this.tested.add(code);

    let chatterMs: number | null = null;
    const up = this.lastUp.get(code);
    if (up !== undefined && time - up < CHATTER_MS) {
      chatterMs = Math.max(0, Math.round(time - up));
      const prev = this.chatter.get(code);
      this.chatter.set(code, prev === undefined ? chatterMs : Math.min(prev, chatterMs));
    }
    return { firstTime, chatterMs };
  }

  keyup(code: string, time: number): void {
    // Certaines touches (Impr. écran sous Windows) n'envoient que le relâchement : on les compte quand même.
    if (!this.tested.has(code)) this.tested.add(code);
    this.down.delete(code);
    this.lastUp.set(code, time);
  }

  /** La fenêtre a perdu le focus : les relâchements ne nous parviendront pas. */
  releaseAll(): string[] {
    const released = [...this.down];
    this.down.clear();
    return released;
  }

  reset(): void {
    this.down.clear();
    this.tested.clear();
    this.chatter.clear();
    this.lastUp.clear();
    this.maxSimultaneous = 0;
  }

  /** Nombre de touches testées parmi celles affichées. */
  testedAmong(codes: readonly string[]): number {
    return codes.reduce((n, c) => n + (this.tested.has(c) ? 1 : 0), 0);
  }
}

/**
 * Sortie de la zone de capture au clavier : 3 appuis sur Échap en moins de 1,5 s.
 * (Échap seul ne suffit pas : c'est aussi une touche à tester.)
 */
export class EscapeExit {
  private times: number[] = [];

  constructor(
    private readonly count = 3,
    private readonly windowMs = 1500,
  ) {}

  /** Retourne true quand la séquence est complète. */
  press(time: number): boolean {
    this.times = [...this.times.filter((t) => time - t < this.windowMs), time];
    if (this.times.length >= this.count) {
      this.times = [];
      return true;
    }
    return false;
  }

  clear(): void {
    this.times = [];
  }
}

/** Côté de la touche (KeyboardEvent.location). */
export type KeyPosition = 'standard' | 'left' | 'right' | 'numpad';

export function keyPosition(location: number): KeyPosition {
  return (['standard', 'left', 'right', 'numpad'] as const)[location] ?? 'standard';
}

/** Ce que la touche a produit, lisible : « Space » pour une espace, « Dead key » pour un accent en attente. */
export function describeKey(key: string, names: { space: string; dead: string }): string {
  if (key === ' ') return names.space;
  if (key === 'Dead') return names.dead;
  return key;
}
