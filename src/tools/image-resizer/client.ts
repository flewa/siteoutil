import { announce } from '~/lib/client/announce';
import { DecodeError, decodeImage, sniffFormat } from '~/lib/client/decode-image';
import { downloadBlob } from '~/lib/client/download';
import { matchesAccept } from '~/lib/client/files';
import { readStored, writeStored } from '~/lib/client/storage';
import { ACCEPT, MAX_PIXELS } from '~/lib/image-format';
import { formatBytes } from '~/lib/format-bytes';
import {
  JPEG_QUALITIES,
  MAX_ZOOM,
  clampSide,
  coverScale,
  fillView,
  fitView,
  isUpscaled,
  minZoomPercent,
  outputFileName,
  panBy,
  positionPercent,
  ratioLabel,
  setPosition,
  showsBackground,
  visibleArea,
  zoomAt,
  zoomPercent,
  type Size,
  type View,
} from './logic';
import { CUSTOM, DEFAULT_PRESET, NETWORK_NAMES, NETWORKS, presetById, presetsOf, type NetworkId, type Preset } from './presets';

const SETTINGS_KEY = 'image-resizer:settings';
/** Côté maximal de la copie réduite utilisée pour l'aperçu (l'export repart toujours de l'image d'origine). */
const PREVIEW_SIDE = 2048;

type FileType = 'jpeg' | 'png';
type Background = 'blur' | 'white' | 'black' | 'color';
const BACKGROUNDS: Background[] = ['blur', 'white', 'black', 'color'];
type Drawable = ImageBitmap | HTMLCanvasElement;

interface Settings {
  preset: string;
  w: number;
  h: number;
  type: FileType;
  bg: Background;
  color: string;
  guides: boolean;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');
  ctx.imageSmoothingQuality = 'high';
  return [c, ctx];
}

/**
 * Dessine une partie de `src` réduite en plusieurs fois par moitié : une seule grande réduction
 * donne une image granuleuse dans la plupart des navigateurs.
 */
function drawSmooth(
  ctx: CanvasRenderingContext2D,
  src: Drawable,
  sx: number, sy: number, sw: number, sh: number,
  dx: number, dy: number, dw: number, dh: number,
) {
  let source: Drawable = src;
  const temps: HTMLCanvasElement[] = [];
  while (sw / 2 >= dw && sh / 2 >= dh && sw >= 4 && sh >= 4) {
    const [c, cctx] = makeCanvas(sw / 2, sh / 2);
    cctx.drawImage(source, sx, sy, sw, sh, 0, 0, c.width, c.height);
    temps.push(c);
    source = c;
    sx = 0;
    sy = 0;
    sw = c.width;
    sh = c.height;
  }
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, sw, sh, dx, dy, dw, dh);
  for (const c of temps) c.width = c.height = 0;
}

/** Copie réduite (côté maximal `side`), ou l'original s'il est déjà assez petit. */
function reduced(src: ImageBitmap, side: number): Drawable {
  const k = side / Math.max(src.width, src.height);
  if (k >= 1) return src;
  const [c, ctx] = makeCanvas(src.width * k, src.height * k);
  drawSmooth(ctx, src, 0, 0, src.width, src.height, 0, 0, c.width, c.height);
  return c;
}

const supportsFilter = (() => {
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx || !('filter' in ctx)) return false;
    ctx.filter = 'blur(2px)';
    return ctx.filter === 'blur(2px)';
  } catch {
    return false;
  }
})();

export function initImageResizer(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  // Pixels sans séparateur de milliers, comme sur les pages d'aide des réseaux : « 1080 × 1350 ».
  const px = (n: number) => String(Math.round(n));

  const networkSel = $<HTMLSelectElement>('[data-rsz-network]');
  const formatField = $('[data-rsz-format-field]');
  const formatSel = $<HTMLSelectElement>('[data-rsz-format]');
  const customBox = $('[data-rsz-custom]');
  const wInput = $<HTMLInputElement>('[data-rsz-w]');
  const hInput = $<HTMLInputElement>('[data-rsz-h]');
  const sizeInfo = $('[data-rsz-size]');
  const errorEl = $('[data-rsz-error]');
  const statusEl = $('[data-rsz-status]');
  const drop = $('[data-rsz-drop]');
  const fileInput = drop.querySelector<HTMLInputElement>('input[type="file"]')!;
  const stage = $('[data-rsz-stage]');
  const canvas = $<HTMLCanvasElement>('[data-rsz-canvas]');
  const panels = [...root.querySelectorAll<HTMLElement>('[data-rsz-panel]')];
  const meta = $('[data-rsz-meta]');
  const zoom = $<HTMLInputElement>('[data-rsz-zoom]');
  const zoomOut = $('[data-rsz-zoom-out]');
  const pos = { x: $<HTMLInputElement>('[data-rsz-pos="x"]'), y: $<HTMLInputElement>('[data-rsz-pos="y"]') };
  const posOut = { x: $('[data-rsz-pos-out="x"]'), y: $('[data-rsz-pos-out="y"]') };
  const downloadBtn = $<HTMLButtonElement>('[data-rsz-download]');
  const downloadLabel = $('[data-rsz-download-label]');
  const result = $('[data-rsz-result]');
  const usedEl = $('[data-rsz-used]');
  const warnEl = $('[data-rsz-warn]');
  const legendEl = $('[data-rsz-legend]');
  const bgSel = $<HTMLSelectElement>('[data-rsz-bg]');
  const colorField = $('[data-rsz-color-field]');
  const colorInput = $<HTMLInputElement>('[data-rsz-color]');
  const typeRadios = [...root.querySelectorAll<HTMLInputElement>('input[name="rsz-type"]')];
  const typeHint = $('[data-rsz-type-hint]');
  const guidesBox = $<HTMLInputElement>('[data-rsz-guides]');

  /* ---------------- Réglages ---------------- */
  const settings: Settings = { preset: DEFAULT_PRESET, w: 1080, h: 1080, type: 'jpeg', bg: 'blur', color: '#ffffff', guides: true };
  try {
    const saved = JSON.parse(readStored(SETTINGS_KEY) ?? 'null') as Partial<Settings> | null;
    if (saved) {
      if (typeof saved.preset === 'string' && (saved.preset === CUSTOM || presetById(saved.preset))) settings.preset = saved.preset;
      if (typeof saved.w === 'number') settings.w = clampSide(saved.w, 1080);
      if (typeof saved.h === 'number') settings.h = clampSide(saved.h, 1080);
      if (saved.type === 'png' || saved.type === 'jpeg') settings.type = saved.type;
      if (BACKGROUNDS.includes(saved.bg as Background)) settings.bg = saved.bg as Background;
      if (typeof saved.color === 'string' && /^#[0-9a-f]{6}$/i.test(saved.color)) settings.color = saved.color;
      if (typeof saved.guides === 'boolean') settings.guides = saved.guides;
    }
  } catch {
    /* réglages illisibles : valeurs par défaut */
  }
  const save = () => writeStored(SETTINGS_KEY, JSON.stringify(settings));

  /* ---------------- État ---------------- */
  let bitmap: ImageBitmap | null = null;
  let preview: Drawable | null = null;
  /** Toute petite copie de l'image, agrandie et floutée pour le fond « photo floutée ». */
  let tiny: Drawable | null = null;
  let img: Size = { w: 1, h: 1 };
  let fileName = 'image';
  let view: View = { scale: 1, x: 0, y: 0 };
  /** Cadrage gardé par format, pour la même image. */
  const views = new Map<string, View>();
  let exporting = false;
  let warned = false;

  const preset = (): Preset | null => (settings.preset === CUSTOM ? null : presetById(settings.preset)!);
  const frame = (): Size => {
    const p = preset();
    return p ? { w: p.w, h: p.h } : { w: settings.w, h: settings.h };
  };
  const frameKey = () => `${settings.preset}:${frame().w}x${frame().h}`;

  /* ---------------- Choix du format ---------------- */
  function fillFormats(network: NetworkId) {
    formatSel.replaceChildren(
      ...presetsOf(network).map((p) => {
        const o = document.createElement('option');
        o.value = p.id;
        o.textContent = fmt('option', { name: str[`preset.${p.id}`]!, w: p.w, h: p.h });
        return o;
      }),
    );
  }

  function renderPresetControls() {
    const p = preset();
    networkSel.value = p ? p.network : CUSTOM;
    if (p) {
      fillFormats(p.network);
      formatSel.value = p.id;
    }
    formatField.hidden = !p;
    customBox.hidden = !!p;
    wInput.value = String(settings.w);
    hInput.value = String(settings.h);
  }

  function renderFrameTexts() {
    const f = frame();
    const p = preset();
    sizeInfo.textContent = fmt('sizeInfo', { w: px(f.w), h: px(f.h), ratio: ratioLabel(f.w, f.h, locale) });
    downloadLabel.textContent = fmt('download', { w: px(f.w), h: px(f.h), type: str[`type.${settings.type}`]! });
    const legend: string[] = [];
    const g = p?.guide;
    if (g && settings.guides) legend.push(str[g.kind === 'safe' ? `guide.safe.${g.scope}` : `guide.${g.kind}`]!);
    if (p?.tip) legend.push(str[`tip.${p.id}`]!);
    legendEl.textContent = legend.join(' ');
    legendEl.hidden = legend.length === 0;
  }

  function frameChanged() {
    save();
    renderFrameTexts();
    result.textContent = '';
    if (!bitmap) return;
    view = views.get(frameKey()) ?? fillView(img, frame());
    layoutStage();
    update();
  }

  networkSel.addEventListener('change', () => {
    if (networkSel.value === CUSTOM) {
      settings.preset = CUSTOM;
    } else {
      const network = NETWORKS.find((n) => n === networkSel.value) ?? 'instagram';
      settings.preset = presetsOf(network)[0]!.id;
    }
    renderPresetControls();
    frameChanged();
  });

  formatSel.addEventListener('change', () => {
    if (!presetById(formatSel.value)) return;
    settings.preset = formatSel.value;
    frameChanged();
  });

  for (const [input, key] of [[wInput, 'w'], [hInput, 'h']] as const) {
    // « change » : à la sortie du champ ou avec Entrée, pas à chaque chiffre tapé.
    input.addEventListener('change', () => {
      settings[key] = clampSide(input.valueAsNumber, settings[key]);
      input.value = String(settings[key]);
      frameChanged();
    });
  }

  /* ---------------- Aperçu ---------------- */
  let frameRect = { x: 0, y: 0, w: 1, h: 1, d: 1 };
  let drawQueued = false;

  /** Hauteur de l'aperçu selon le format : une bannière très large n'a pas besoin d'un grand cadre. */
  function layoutStage() {
    if (stage.hidden) return;
    const width = stage.clientWidth;
    const f = frame();
    const m = width < 480 ? 12 : 24;
    const narrow = window.matchMedia('(max-width: 47.99rem)').matches;
    const maxH = Math.min(window.innerHeight * (narrow ? 0.42 : 0.52), 600);
    const h = Math.max(160, Math.min(maxH, (width - 2 * m) * (f.h / f.w) + 2 * m));
    stage.style.height = `${Math.round(h)}px`;
  }

  function scheduleDraw() {
    if (drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => {
      drawQueued = false;
      drawPreview();
    });
  }

  function paintBackground(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
    if (settings.bg !== 'blur' || !tiny) {
      ctx.fillStyle = settings.bg === 'black' ? '#000000' : settings.bg === 'color' ? settings.color : '#ffffff';
      ctx.fillRect(x, y, w, h);
      return;
    }
    // Photo agrandie pour couvrir le cadre, floutée ; débord de 10 % pour que le flou n'éclaircisse pas les bords.
    const k = Math.max(w / tiny.width, h / tiny.height) * 1.1;
    const bw = tiny.width * k;
    const bh = tiny.height * k;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    if (supportsFilter) ctx.filter = `blur(${Math.max(2, Math.round(Math.max(w, h) / 60))}px)`;
    ctx.drawImage(tiny, x + (w - bw) / 2, y + (h - bh) / 2, bw, bh);
    ctx.restore();
  }

  function drawGuides(ctx: CanvasRenderingContext2D) {
    const g = preset()?.guide;
    if (!g || !settings.guides) return;
    const { x: fx, y: fy, w: fw, h: fh, d } = frameRect;
    // Trait sombre sous un trait clair : visible sur n'importe quelle photo.
    const stroke = (path: Path2D, dashed: boolean) => {
      ctx.setLineDash([]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.stroke(path);
      ctx.setLineDash(dashed ? [6, 5] : []);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke(path);
      ctx.setLineDash([]);
    };
    if (g.kind === 'circle') {
      const r = Math.min(fw, fh) / 2;
      const circle = new Path2D();
      circle.arc(fx + fw / 2, fy + fh / 2, r, 0, Math.PI * 2);
      const outside = new Path2D();
      outside.rect(fx, fy, fw, fh);
      outside.addPath(circle);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fill(outside, 'evenodd');
      stroke(circle, false);
    } else if (g.kind === 'bands') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.fillRect(fx, fy, fw, g.top * d);
      ctx.fillRect(fx, fy + fh - g.bottom * d, fw, g.bottom * d);
      const lines = new Path2D();
      lines.moveTo(fx, fy + g.top * d);
      lines.lineTo(fx + fw, fy + g.top * d);
      lines.moveTo(fx, fy + fh - g.bottom * d);
      lines.lineTo(fx + fw, fy + fh - g.bottom * d);
      stroke(lines, true);
    } else {
      const rect = new Path2D();
      rect.rect(fx + g.x * d, fy + g.y * d, g.w * d, g.h * d);
      const outside = new Path2D();
      outside.rect(fx, fy, fw, fh);
      outside.addPath(rect);
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fill(outside, 'evenodd');
      stroke(rect, true);
    }
  }

  function drawPreview() {
    if (!preview || stage.hidden) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = stage.clientWidth;
    const ch = stage.clientHeight;
    if (canvas.width !== Math.round(cw * dpr) || canvas.height !== Math.round(ch * dpr)) {
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);
    const f = frame();
    const m = cw < 480 ? 12 : 24;
    const d = Math.min((cw - 2 * m) / f.w, (ch - 2 * m) / f.h);
    const fw = f.w * d;
    const fh = f.h * d;
    const fx = (cw - fw) / 2;
    const fy = (ch - fh) / 2;
    frameRect = { x: fx, y: fy, w: fw, h: fh, d };

    // Même règle que pour le fichier : le fond passe aussi sous les zones transparentes d'un JPG.
    if (settings.type === 'jpeg' || showsBackground(view, img, f)) paintBackground(ctx, fx, fy, fw, fh);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(preview, fx + view.x * d, fy + view.y * d, img.w * view.scale * d, img.h * view.scale * d);

    // Ce qui sera coupé reste visible, assombri, autour du cadre.
    const outside = new Path2D();
    outside.rect(0, 0, cw, ch);
    outside.rect(fx, fy, fw, fh);
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fill(outside, 'evenodd');

    drawGuides(ctx);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(fx - 0.5, fy - 0.5, fw + 1, fh + 1);
  }

  /* ---------------- Mise à jour des commandes ---------------- */
  function update() {
    const f = frame();
    views.set(frameKey(), view);

    const minZoom = minZoomPercent(img, f);
    zoom.min = String(minZoom);
    zoom.max = String(MAX_ZOOM * 100);
    const z = zoomPercent(view, img, f);
    zoom.value = String(z);
    const zText = fmt('percent', { v: z });
    zoom.setAttribute('aria-valuetext', zText);
    zoomOut.textContent = zText;

    for (const axis of ['x', 'y'] as const) {
      const p = positionPercent(view, axis, img, f);
      pos[axis].disabled = p === null;
      pos[axis].value = String(p ?? 50);
      const text = p === null ? '' : fmt('percent', { v: p });
      posOut[axis].textContent = text;
      if (text) pos[axis].setAttribute('aria-valuetext', text);
      else pos[axis].removeAttribute('aria-valuetext');
    }

    const area = visibleArea(view, img, f);
    usedEl.textContent = fmt('usedArea', { w: px(area.sw), h: px(area.sh), iw: px(img.w), ih: px(img.h) });
    const up = isUpscaled(view);
    warnEl.textContent = up ? fmt('upscaled', { w: px(f.w), h: px(f.h) }) : '';
    // Dit une fois quand l'avertissement apparaît, pas à chaque mouvement.
    if (up && !warned) announce(warnEl.textContent);
    warned = up;

    scheduleDraw();
  }

  function setView(v: View) {
    view = v;
    result.textContent = '';
    update();
  }

  /* ---------------- Manipulation ---------------- */
  /** Point de l'aperçu (pixels CSS) en pixels de sortie dans le cadre. */
  const toFrame = (clientX: number, clientY: number) => {
    const r = stage.getBoundingClientRect();
    return { x: (clientX - r.left - frameRect.x) / frameRect.d, y: (clientY - r.top - frameRect.y) / frameRect.d };
  };
  const center = () => ({ x: frame().w / 2, y: frame().h / 2 });

  const pointers = new Map<number, { x: number; y: number }>();

  stage.addEventListener('pointerdown', (e) => {
    if (!bitmap || (e.pointerType === 'mouse' && e.button !== 0)) return;
    try {
      stage.setPointerCapture(e.pointerId);
    } catch {
      /* pointeur déjà relâché : le glisser continue sans capture */
    }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    stage.classList.add('is-dragging');
  });

  stage.addEventListener('pointermove', (e) => {
    const prev = pointers.get(e.pointerId);
    if (!prev) return;
    const f = frame();
    if (pointers.size === 1) {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      setView(panBy(view, (e.clientX - prev.x) / frameRect.d, (e.clientY - prev.y) / frameRect.d, img, f));
      return;
    }
    // Deux doigts : pincement (zoom autour du milieu des doigts) et déplacement du milieu.
    const [a, b] = [...pointers.values()];
    const before = { mid: { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 }, dist: Math.hypot(a!.x - b!.x, a!.y - b!.y) };
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const [c, d] = [...pointers.values()];
    const mid = { x: (c!.x + d!.x) / 2, y: (c!.y + d!.y) / 2 };
    const dist = Math.hypot(c!.x - d!.x, c!.y - d!.y);
    if (before.dist < 1) return;
    const anchor = toFrame(before.mid.x, before.mid.y);
    let v = zoomAt(view, view.scale * (dist / before.dist), anchor.x, anchor.y, img, f);
    v = panBy(v, (mid.x - before.mid.x) / frameRect.d, (mid.y - before.mid.y) / frameRect.d, img, f);
    setView(v);
  });

  const endPointer = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size === 0) stage.classList.remove('is-dragging');
  };
  stage.addEventListener('pointerup', endPointer);
  stage.addEventListener('pointercancel', endPointer);

  stage.addEventListener(
    'wheel',
    (e) => {
      if (!bitmap) return;
      e.preventDefault();
      const step = e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY;
      const a = toFrame(e.clientX, e.clientY);
      setView(zoomAt(view, view.scale * Math.exp(-step * 0.0015), a.x, a.y, img, frame()));
    },
    { passive: false },
  );

  stage.addEventListener('keydown', (e) => {
    if (!bitmap || e.ctrlKey || e.metaKey || e.altKey) return;
    const f = frame();
    const k = e.shiftKey ? 0.1 : 0.01;
    const c = center();
    let v: View | null = null;
    switch (e.key) {
      case 'ArrowLeft': v = panBy(view, -f.w * k, 0, img, f); break;
      case 'ArrowRight': v = panBy(view, f.w * k, 0, img, f); break;
      case 'ArrowUp': v = panBy(view, 0, -f.h * k, img, f); break;
      case 'ArrowDown': v = panBy(view, 0, f.h * k, img, f); break;
      case '+': case '=': v = zoomAt(view, view.scale * 1.1, c.x, c.y, img, f); break;
      case '-': case '_': v = zoomAt(view, view.scale / 1.1, c.x, c.y, img, f); break;
      case '0': v = fillView(img, f); break;
    }
    if (!v) return;
    e.preventDefault();
    setView(v);
  });

  zoom.addEventListener('input', () => {
    const f = frame();
    const c = center();
    setView(zoomAt(view, (coverScale(img, f) * zoom.valueAsNumber) / 100, c.x, c.y, img, f));
  });
  for (const axis of ['x', 'y'] as const) {
    pos[axis].addEventListener('input', () => setView(setPosition(view, axis, pos[axis].valueAsNumber, img, frame())));
  }
  $('[data-rsz-fill]').addEventListener('click', () => setView(fillView(img, frame())));
  $('[data-rsz-fit]').addEventListener('click', () => setView(fitView(img, frame())));

  /* ---------------- Fond, type de fichier, repères ---------------- */
  function renderOptions() {
    bgSel.value = settings.bg;
    colorField.hidden = settings.bg !== 'color';
    colorInput.value = settings.color;
    for (const r of typeRadios) r.checked = r.value === settings.type;
    typeHint.textContent = str[`typeHint.${settings.type}`]!;
    guidesBox.checked = settings.guides;
  }

  bgSel.addEventListener('change', () => {
    if (!BACKGROUNDS.includes(bgSel.value as Background)) return;
    settings.bg = bgSel.value as Background;
    colorField.hidden = settings.bg !== 'color';
    save();
    result.textContent = '';
    scheduleDraw();
  });
  colorInput.addEventListener('input', () => {
    settings.color = colorInput.value;
    save();
    scheduleDraw();
  });
  for (const r of typeRadios) {
    r.addEventListener('change', () => {
      if (!r.checked || (r.value !== 'jpeg' && r.value !== 'png')) return;
      settings.type = r.value;
      save();
      renderOptions();
      renderFrameTexts();
      result.textContent = '';
    });
  }
  guidesBox.addEventListener('change', () => {
    settings.guides = guidesBox.checked;
    save();
    renderFrameTexts();
    scheduleDraw();
  });

  /* ---------------- Ouverture d'une image ---------------- */
  function showEditor(on: boolean) {
    root.classList.toggle('has-image', on);
    drop.hidden = on;
    stage.hidden = !on;
    meta.hidden = !on;
    for (const p of panels) p.hidden = !on;
  }

  let openCount = 0;

  async function open(file: File) {
    // Deux fichiers choisis coup sur coup : seul le dernier compte, même si le premier (HEIC) finit après.
    const ticket = ++openCount;
    errorEl.textContent = '';
    statusEl.textContent = str.opening!;
    let bmp: ImageBitmap;
    try {
      const format = await sniffFormat(file);
      bmp = await decodeImage(file, format, () => {
        statusEl.textContent = str.loadingHeic!;
        announce(str.loadingHeic!);
      });
    } catch (err) {
      if (ticket !== openCount) return;
      statusEl.textContent = '';
      errorEl.textContent = str[`error.${err instanceof DecodeError ? err.kind : 'decode'}`]!;
      return;
    }
    if (ticket !== openCount) {
      bmp.close();
      return;
    }
    statusEl.textContent = '';
    if (bmp.width * bmp.height > MAX_PIXELS) {
      errorEl.textContent = fmt('error.tooLarge', { mp: Math.round((bmp.width * bmp.height) / 1e6) });
      bmp.close();
      return;
    }
    // Copies réduites d'abord : en cas d'échec (mémoire), l'image précédente reste utilisable.
    let nextPreview: Drawable;
    let nextTiny: Drawable;
    try {
      nextPreview = reduced(bmp, PREVIEW_SIDE);
      nextTiny = reduced(bmp, 48);
    } catch {
      bmp.close();
      errorEl.textContent = str['error.encode']!;
      return;
    }
    for (const old of [preview, tiny]) if (old instanceof HTMLCanvasElement) old.width = old.height = 0;
    bitmap?.close();
    bitmap = bmp;
    preview = nextPreview;
    tiny = nextTiny;
    img = { w: bmp.width, h: bmp.height };
    fileName = file.name;
    views.clear();
    warned = false;
    view = fillView(img, frame());
    result.textContent = '';
    // Le champ de fichier vient d'être masqué : sans cela, le focus clavier repartirait du haut de la page.
    const focusLost = drop.contains(document.activeElement) || document.activeElement === document.body;
    showEditor(true);
    if (focusLost) stage.focus({ preventScroll: true });
    layoutStage();
    update();
    announce(fmt('announceOpened', { name: file.name, w: px(img.w), h: px(img.h) }));
    // L'aperçu et le bouton Télécharger doivent tenir dans l'écran : défilement du strict nécessaire,
    // sans dépasser le haut de l'outil.
    const bottom = Math.max(stage.getBoundingClientRect().bottom, downloadBtn.getBoundingClientRect().bottom);
    const overflow = Math.min(bottom + 16 - window.innerHeight, root.getBoundingClientRect().top);
    if (overflow > 0) window.scrollBy(0, overflow);
  }

  root.addEventListener('filedrop', (e) => {
    const file = (e as CustomEvent<{ files: File[] }>).detail.files[0];
    if (file) void open(file);
  });

  $('[data-rsz-change]').addEventListener('click', () => fileInput.click());

  // Déposer un fichier sur l'aperçu remplace l'image.
  stage.addEventListener('dragover', (e) => e.preventDefault());
  stage.addEventListener('drop', (e) => {
    e.preventDefault();
    const file = [...(e.dataTransfer?.files ?? [])].find((f) => matchesAccept(f, ACCEPT));
    if (file) void open(file);
    else if (e.dataTransfer?.files.length) errorEl.textContent = str['error.unknown']!;
  });

  /* ---------------- Export ---------------- */
  function renderOutput(): HTMLCanvasElement {
    const f = frame();
    const [c, ctx] = makeCanvas(f.w, f.h);
    if (settings.type === 'jpeg' || showsBackground(view, img, f)) paintBackground(ctx, 0, 0, f.w, f.h);
    const a = visibleArea(view, img, f);
    drawSmooth(ctx, bitmap!, a.sx, a.sy, a.sw, a.sh, a.dx, a.dy, a.dw, a.dh);
    return c;
  }

  const toBlob = (c: HTMLCanvasElement, type: string, q?: number) =>
    new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, q));

  downloadBtn.addEventListener('click', async () => {
    if (!bitmap || exporting) return;
    exporting = true;
    downloadBtn.disabled = true;
    downloadBtn.setAttribute('aria-busy', 'true');
    downloadLabel.textContent = str.creating!;
    result.textContent = '';
    // Laisse le navigateur afficher « Création du fichier… » avant le calcul.
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
    const p = preset();
    const f = frame();
    let message = '';
    try {
      const out = renderOutput();
      let blob: Blob | null = null;
      let quality: number = JPEG_QUALITIES[0];
      if (settings.type === 'jpeg') {
        for (const q of p?.maxBytes ? JPEG_QUALITIES : JPEG_QUALITIES.slice(0, 1)) {
          quality = q;
          blob = await toBlob(out, 'image/jpeg', q);
          if (!blob || !p?.maxBytes || blob.size <= p.maxBytes) break;
        }
      } else {
        blob = await toBlob(out, 'image/png');
      }
      out.width = out.height = 0;
      if (!blob) throw new Error('encode');
      const name = outputFileName(fileName, p?.file ?? null, f, settings.type === 'jpeg' ? 'jpg' : 'png');
      downloadBlob(blob, name);
      message = fmt('downloaded', { name, size: formatBytes(blob.size, locale) });
      if (p?.maxBytes) {
        const vars = { size: formatBytes(blob.size, locale), limit: formatBytes(p.maxBytes, locale), network: NETWORK_NAMES[p.network], q: Math.round(quality * 100) };
        if (blob.size > p.maxBytes) message += ` ${fmt(settings.type === 'png' ? 'tooHeavy' : 'tooHeavyJpeg', vars)}`;
        else if (quality < JPEG_QUALITIES[0]) message += ` ${fmt('reduced', vars)}`;
      }
    } catch {
      message = str['error.encode']!;
    } finally {
      exporting = false;
      downloadBtn.disabled = false;
      downloadBtn.removeAttribute('aria-busy');
      renderFrameTexts();
    }
    result.textContent = message;
    announce(message);
    downloadBtn.focus();
  });

  /* ---------------- Démarrage ---------------- */
  new ResizeObserver(() => {
    layoutStage();
    scheduleDraw();
  }).observe(root);

  renderPresetControls();
  renderOptions();
  renderFrameTexts();
}
