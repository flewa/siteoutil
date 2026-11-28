import { FIXER_COLORS, FIXER_SIZE, TEST_COLORS, arrowDelta, clampSquare, stepColor } from './logic';

type Mode = 'colors' | 'fixer';

const IDLE_MS = 2500;

export function initDeadPixelTest(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));

  const overlay = root.querySelector<HTMLElement>('[data-pix-overlay]')!;
  const bar = overlay.querySelector<HTMLElement>('[data-pix-bar]')!;
  const hint = overlay.querySelector<HTMLElement>('[data-pix-overlay-hint]')!;
  const keysHint = overlay.querySelector<HTMLElement>('[data-pix-overlay-keys]')!;
  const pos = overlay.querySelector<HTMLElement>('[data-pix-pos]')!;
  const closeLabel = overlay.querySelector<HTMLElement>('[data-pix-close-label]')!;
  const square = overlay.querySelector<HTMLElement>('[data-pix-square]')!;
  // Hors de l'outil pour couvrir la page entière (et ne pas devenir « inert » avec elle).
  document.body.append(overlay);

  let mode: Mode = 'colors';
  let index = 0;
  let opener: HTMLElement | null = null;
  let idleTimer = 0;
  let frame = 0;
  let sq = { x: 0, y: 0 };
  /** Éléments rendus inertes par l'outil (et seulement eux sont restaurés). */
  let madeInert: HTMLElement[] = [];

  /* ---------------- Ouverture / fermeture ---------------- */
  const pageParts = () => [...document.body.children].filter((el): el is HTMLElement => el !== overlay && el instanceof HTMLElement);

  function open(nextMode: Mode, startIndex = 0, from?: HTMLElement) {
    mode = nextMode;
    opener = from ?? (document.activeElement as HTMLElement | null);
    overlay.dataset.mode = mode;
    overlay.hidden = false;
    // Le reste de la page devient inactif : le clavier et les lecteurs d'écran restent dans le test.
    madeInert = pageParts().filter((el) => !el.inert);
    for (const el of madeInert) el.inert = true;
    document.documentElement.style.overflow = 'hidden';
    if (mode === 'colors') {
      showColor(startIndex);
      hint.textContent = str.overlayHint!;
      keysHint.textContent = str.overlayKeys!;
      closeLabel.textContent = str.close!;
    } else {
      overlay.style.background = '#000';
      overlay.setAttribute('aria-label', str.fixerLabel!);
      hint.textContent = str.fixerHint!;
      keysHint.textContent = str.fixerKeys!;
      closeLabel.textContent = str.fixerStop!;
      square.hidden = false;
      moveSquare((innerWidth - FIXER_SIZE) / 2, (innerHeight - FIXER_SIZE) / 2);
      flash();
    }
    overlay.focus();
    wake();
    // Plein écran quand le navigateur le permet (pas sur iPhone) : l'overlay couvre déjà la fenêtre sinon.
    overlay.requestFullscreen?.().catch(() => undefined);
  }

  function close() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    cancelAnimationFrame(frame);
    window.clearTimeout(idleTimer);
    square.hidden = true;
    for (const el of madeInert) el.inert = false;
    madeInert = [];
    document.documentElement.style.overflow = '';
    const target = opener;
    // En sortant du plein écran, le navigateur remet le focus sur l'élément qui l'avait (l'écran de test, caché) :
    // on rend donc le focus au bouton d'origine une fois la sortie terminée.
    const restore = () => target?.focus();
    if (document.fullscreenElement) {
      void document.exitFullscreen().then(restore, restore);
    } else {
      restore();
      requestAnimationFrame(restore);
    }
  }

  // Échap en plein écran est capté par le navigateur (sortie du plein écran) : on ferme le test avec.
  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && !overlay.hidden) close();
  });

  /* ---------------- Couleurs ---------------- */
  function showColor(i: number) {
    index = i;
    const color = TEST_COLORS[index]!;
    overlay.style.background = color.hex;
    const name = str[`color.${color.id}`]!;
    overlay.setAttribute('aria-label', fmt('overlayLabel', { color: name }));
    pos.textContent = fmt('position', { color: name, n: index + 1, total: TEST_COLORS.length });
  }

  const step = (delta: 1 | -1) => showColor(stepColor(index, delta));

  /* ---------------- Commandes qui s'effacent ---------------- */
  function wake() {
    overlay.classList.remove('is-idle');
    window.clearTimeout(idleTimer);
    idleTimer = window.setTimeout(() => {
      // On garde la barre si le focus clavier est dessus.
      if (!bar.contains(document.activeElement)) overlay.classList.add('is-idle');
    }, IDLE_MS);
  }

  /* ---------------- Réparateur ---------------- */
  function moveSquare(x: number, y: number) {
    sq = clampSquare(x, y, FIXER_SIZE, innerWidth, innerHeight);
    square.style.transform = `translate(${sq.x}px, ${sq.y}px)`;
  }

  function flash() {
    let n = 0;
    const tick = () => {
      square.style.background = FIXER_COLORS[n % FIXER_COLORS.length]!;
      n++;
      frame = requestAnimationFrame(tick);
    };
    tick();
  }

  let drag: { dx: number; dy: number } | null = null;
  square.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    square.setPointerCapture(e.pointerId);
    drag = { dx: e.clientX - sq.x, dy: e.clientY - sq.y };
  });
  square.addEventListener('pointermove', (e) => {
    if (drag) moveSquare(e.clientX - drag.dx, e.clientY - drag.dy);
  });
  square.addEventListener('pointerup', () => (drag = null));
  // Geste interrompu par le système (notification, bord de l'écran) : on lâche le carré.
  square.addEventListener('pointercancel', () => (drag = null));
  square.addEventListener('click', (e) => e.stopPropagation());

  /* ---------------- Événements de l'écran plein ---------------- */
  // Seule la souris réveille les commandes en bougeant : au doigt, le premier appui sert à les afficher.
  overlay.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && wake());
  overlay.addEventListener('click', (e) => {
    if (bar.contains(e.target as Node)) return;
    // Commandes masquées : le premier appui les montre (sinon, au doigt, impossible de trouver « Terminer »).
    if (overlay.classList.contains('is-idle')) return wake();
    wake();
    if (mode === 'colors') step(1);
  });

  overlay.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      return close();
    }
    if (mode === 'fixer') {
      const d = arrowDelta(e.key, e.shiftKey);
      if (d) {
        e.preventDefault();
        moveSquare(sq.x + d.dx, sq.y + d.dy);
      }
      return;
    }
    const onButton = (e.target as Element).closest('button');
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || ((e.key === ' ' || e.key === 'Enter') && !onButton)) {
      e.preventDefault();
      step(1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      step(-1);
    }
    if (e.key !== 'Tab') wake();
  });

  // Le focus ne sort pas de l'écran plein (la page derrière est inerte, mais le navigateur peut viser sa barre d'adresse).
  overlay.addEventListener('focusin', wake);

  overlay.querySelector('[data-pix-prev]')!.addEventListener('click', () => step(-1));
  overlay.querySelector('[data-pix-next]')!.addEventListener('click', () => step(1));
  overlay.querySelector('[data-pix-close]')!.addEventListener('click', close);
  window.addEventListener('resize', () => !square.hidden && moveSquare(sq.x, sq.y));

  /* ---------------- Boutons de la page ---------------- */
  root.querySelector<HTMLButtonElement>('[data-pix-start]')!.addEventListener('click', (e) => open('colors', 0, e.currentTarget as HTMLElement));
  for (const btn of root.querySelectorAll<HTMLButtonElement>('[data-pix-color]')) {
    btn.addEventListener('click', () => open('colors', Number(btn.dataset.pixColor), btn));
  }
  root.querySelector<HTMLButtonElement>('[data-pix-fixer]')!.addEventListener('click', (e) => open('fixer', 0, e.currentTarget as HTMLElement));
}
