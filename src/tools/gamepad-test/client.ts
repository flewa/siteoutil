import { announce } from '~/lib/client/announce';
import { buttonLabel, clampToCircle, detectFamily, measureDrift, standardButtonCount, type Family, type Point } from './logic';

const STICK_TRAVEL = 18; // px dans le dessin (viewBox) entre le centre et le bord
const COUNTDOWN_S = 3;
const RECORD_S = 5;

type Phase = 'idle' | 'countdown' | 'recording';

export function initGamepadTest(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;

  const status = $('[data-pad-status]');
  const selectField = $('[data-pad-select-field]');
  const select = $<HTMLSelectElement>('[data-pad-select]');
  const svg = $('[data-pad-svg]');
  const driftBtn = $<HTMLButtonElement>('[data-pad-drift]');
  const vibrateBtn = $<HTMLButtonElement>('[data-pad-vibrate]');
  const driftOut = $('[data-pad-drift-out]');
  const rawButtons = $('[data-pad-raw-buttons]');
  const rawAxes = $('[data-pad-raw-axes]');

  let index: number | null = null;
  let family: Family = 'xbox';
  let frame = 0;
  let lastText = 0;
  const tested = new Set<number>();
  let phase: Phase = 'idle';
  let phaseEnd = 0;
  let samples: { left: Point[]; right: Point[] } = { left: [], right: [] };

  const setText = (el: Element, text: string) => {
    if (el.textContent !== text) el.textContent = text;
  };
  const setStat = (name: string, text: string) => setText($(`[data-stat="${name}"]`), text);
  const pct = (v: number) => fmt('percent', { v: Math.round(v * 100) });
  const xy = (p: Point) => `x ${p.x.toFixed(2)}, y ${p.y.toFixed(2)}`;

  // Éléments du dessin, cherchés une seule fois (la boucle tourne 60 fois par seconde).
  const btnEls = new Map<number, { g: Element; fill: SVGRectElement | null }>();
  for (const g of svg.querySelectorAll('g[data-btn]')) {
    btnEls.set(Number(g.getAttribute('data-btn')), { g, fill: g.querySelector<SVGRectElement>('[data-fill]') });
  }
  const stickEls = {
    left: svg.querySelector<SVGCircleElement>('[data-stick="left"]'),
    right: svg.querySelector<SVGCircleElement>('[data-stick="right"]'),
  };

  const pads = () => [...(navigator.getGamepads?.() ?? [])].filter((g): g is Gamepad => g !== null);

  /* ---------------- Connexion ---------------- */
  function refreshList() {
    const list = pads();
    select.innerHTML = '';
    for (const g of list) select.add(new Option(g.id.replace(/\s*\(.*\)\s*$/, '') || `#${g.index}`, String(g.index)));
    selectField.hidden = list.length < 2;
    if (index === null || !list.some((g) => g.index === index)) use(list[0] ?? null);
    else select.value = String(index);
  }

  function use(g: Gamepad | null) {
    cancelDrift();
    tested.clear();
    if (!g) {
      index = null;
      root.dataset.state = 'waiting';
      driftBtn.setAttribute('aria-disabled', 'true');
      vibrateBtn.setAttribute('aria-disabled', 'true');
      for (const el of svg.querySelectorAll('g[data-btn]')) el.classList.remove('is-down', 'is-tested');
      cancelAnimationFrame(frame);
      return;
    }
    index = g.index;
    select.value = String(g.index);
    family = g.mapping === 'standard' ? detectFamily(g.id) : 'generic';
    root.dataset.state = 'connected';
    setText(status, g.mapping === 'standard' ? fmt('connected', { name: g.id.replace(/\s*\(.*\)\s*$/, '') }) : `${fmt('connected', { name: g.id })} ${str.nonStandard}`);
    for (const t of svg.querySelectorAll<SVGTextElement>('g[data-btn] text')) {
      const i = Number(t.closest('g')!.getAttribute('data-btn'));
      t.textContent = buttonLabel(family, i);
    }
    driftBtn.setAttribute('aria-disabled', 'false');
    vibrateBtn.setAttribute('aria-disabled', 'false');
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  }

  window.addEventListener('gamepadconnected', refreshList);
  window.addEventListener('gamepaddisconnected', (e) => {
    const wasCurrent = (e as GamepadEvent).gamepad.index === index;
    refreshList();
    if (wasCurrent && index === null) setText(status, str.disconnected!);
  });
  select.addEventListener('change', () => use(pads().find((g) => g.index === Number(select.value)) ?? null));

  /* ---------------- Lecture ---------------- */
  function loop(now: number) {
    const g = pads().find((p) => p.index === index);
    if (!g) return;
    const standard = g.mapping === 'standard';

    const total = standard ? standardButtonCount(family, g.buttons.length) : g.buttons.length;
    g.buttons.forEach((b, i) => {
      if (b.pressed && !tested.has(i)) {
        tested.add(i);
        // Retour pour les lecteurs d'écran : le dessin, lui, est masqué.
        const count = [...tested].filter((t) => t < total).length;
        announce(fmt('announceButton', { label: buttonLabel(family, i), tested: count, total }));
      }
      const el = btnEls.get(i);
      if (!el) return;
      el.g.classList.toggle('is-down', b.pressed);
      el.g.classList.toggle('is-tested', tested.has(i));
      if (el.fill) el.fill.style.transform = `scaleY(${b.value})`;
    });

    const left = clampToCircle({ x: g.axes[0] ?? 0, y: g.axes[1] ?? 0 });
    const right = clampToCircle({ x: g.axes[2] ?? 0, y: g.axes[3] ?? 0 });
    for (const [name, p] of [['left', left], ['right', right]] as const) {
      const dot = stickEls[name];
      if (dot) dot.style.transform = `translate(${p.x * STICK_TRAVEL}px, ${p.y * STICK_TRAVEL}px)`;
    }

    if (phase === 'recording') {
      samples.left.push(left);
      samples.right.push(right);
    }
    if (phase !== 'idle') stepDrift(now);

    // Le texte n'a pas besoin de 60 mises à jour par seconde.
    if (now - lastText > 100) {
      lastText = now;
      setStat('buttons', `${[...tested].filter((i) => i < total).length} / ${total}`);
      setStat('left', xy(left));
      setStat('right', xy(right));
      setStat('lt', pct(g.buttons[6]?.value ?? 0));
      setStat('rt', pct(g.buttons[7]?.value ?? 0));
      renderRaw(g);
    }
    frame = requestAnimationFrame(loop);
  }

  function renderRaw(g: Gamepad) {
    const buttons = g.buttons.map((b, i) =>
      fmt('rawButton', { n: i, label: buttonLabel(family, i), state: b.pressed ? str.pressed! : str.released!, value: pct(b.value) }),
    );
    const axes = g.axes.map((a, i) => fmt('rawAxis', { n: i, value: a.toFixed(3) }));
    syncList(rawButtons, buttons);
    syncList(rawAxes, axes);
  }

  function syncList(ul: HTMLElement, lines: string[]) {
    while (ul.children.length > lines.length) ul.lastElementChild!.remove();
    lines.forEach((line, i) => {
      const li = (ul.children[i] as HTMLElement | undefined) ?? ul.appendChild(document.createElement('li'));
      setText(li, line);
    });
  }

  /* ---------------- Dérive ---------------- */
  function startDrift() {
    if (index === null || phase !== 'idle') return;
    phase = 'countdown';
    phaseEnd = performance.now() + COUNTDOWN_S * 1000;
    samples = { left: [], right: [] };
    driftBtn.setAttribute('aria-disabled', 'true');
    setText(driftOut, fmt('driftCountdown', { s: COUNTDOWN_S }));
  }

  function stepDrift(now: number) {
    const left = Math.max(0, Math.ceil((phaseEnd - now) / 1000));
    if (phase === 'countdown') {
      if (now >= phaseEnd) {
        phase = 'recording';
        phaseEnd = now + RECORD_S * 1000;
        setText(driftOut, fmt('driftRecording', { s: RECORD_S }));
      } else {
        setText(driftOut, fmt('driftCountdown', { s: left }));
      }
    } else if (phase === 'recording') {
      if (now >= phaseEnd) finishDrift();
      else setText(driftOut, fmt('driftRecording', { s: left }));
    }
  }

  function finishDrift() {
    phase = 'idle';
    driftBtn.setAttribute('aria-disabled', 'false');
    driftOut.innerHTML = '';
    for (const [key, list] of [['stat.left', samples.left], ['stat.right', samples.right]] as const) {
      const r = measureDrift(list);
      const p = document.createElement('p');
      p.textContent = fmt('driftResult', {
        stick: str[key]!,
        level: str[`level.${r.level}`]!,
        value: Math.round(r.max * 100),
        deadzone: r.deadzone,
      });
      driftOut.append(p);
    }
  }

  function cancelDrift() {
    if (phase === 'idle') return;
    phase = 'idle';
    setText(driftOut, '');
    driftBtn.setAttribute('aria-disabled', index === null ? 'true' : 'false');
  }

  driftBtn.addEventListener('click', () => driftBtn.getAttribute('aria-disabled') !== 'true' && startDrift());

  /* ---------------- Vibration ---------------- */
  vibrateBtn.addEventListener('click', async () => {
    if (vibrateBtn.getAttribute('aria-disabled') === 'true') return;
    const g = pads().find((p) => p.index === index) as (Gamepad & { vibrationActuator?: { playEffect?: Function } }) | undefined;
    const actuator = g?.vibrationActuator;
    if (!actuator?.playEffect) {
      setText(driftOut, str.vibrateNo!);
      return;
    }
    try {
      await actuator.playEffect('dual-rumble', { duration: 600, strongMagnitude: 1, weakMagnitude: 0.6 });
    } catch {
      setText(driftOut, str.vibrateNo!);
    }
  });

  /* ---------------- Démarrage ---------------- */
  if (typeof navigator.getGamepads !== 'function') {
    root.dataset.state = 'unsupported';
    setText(status, str.unsupported!);
    return;
  }
  refreshList();
}
