/**
 * Géométrie du recadrage. Tout est exprimé en pixels de sortie : le cadre fait W × H,
 * l'image d'origine (iw × ih) est agrandie de `scale` et son coin haut gauche est en (x, y).
 */

export interface View {
  scale: number;
  x: number;
  y: number;
}

export interface Size {
  w: number;
  h: number;
}

/** Zoom maximal, en multiple du zoom qui remplit juste le cadre. */
export const MAX_ZOOM = 4;

export const MIN_SIDE = 16;
export const MAX_SIDE = 6000;

/** Qualités JPG essayées dans l'ordre quand le réseau impose un poids maximal. */
export const JPEG_QUALITIES = [0.92, 0.85, 0.78, 0.7, 0.6] as const;

export const coverScale = (img: Size, frame: Size) => Math.max(frame.w / img.w, frame.h / img.h);
export const containScale = (img: Size, frame: Size) => Math.min(frame.w / img.w, frame.h / img.h);

/**
 * Bornes de position sur un axe. Si l'image dépasse le cadre, elle doit le couvrir (pas de bord vide) ;
 * si elle est plus petite, elle reste entière dans le cadre.
 */
export function axisRange(imageSize: number, frameSize: number): [number, number] {
  const d = frameSize - imageSize;
  return [Math.min(0, d), Math.max(0, d)];
}

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

export function clampView(v: View, img: Size, frame: Size): View {
  const scale = clamp(v.scale, containScale(img, frame), coverScale(img, frame) * MAX_ZOOM);
  const [x0, x1] = axisRange(img.w * scale, frame.w);
  const [y0, y1] = axisRange(img.h * scale, frame.h);
  return { scale, x: clamp(v.x, x0, x1), y: clamp(v.y, y0, y1) };
}

function centered(scale: number, img: Size, frame: Size): View {
  return { scale, x: (frame.w - img.w * scale) / 2, y: (frame.h - img.h * scale) / 2 };
}

/** Image qui remplit le cadre, centrée (point de départ de chaque format). */
export const fillView = (img: Size, frame: Size) => centered(coverScale(img, frame), img, frame);

/** Image entière visible, centrée. */
export const fitView = (img: Size, frame: Size) => centered(containScale(img, frame), img, frame);

/** Zoom en gardant fixe le point (ax, ay) du cadre (curseur, milieu des doigts ou centre). */
export function zoomAt(v: View, scale: number, ax: number, ay: number, img: Size, frame: Size): View {
  const s = clamp(scale, containScale(img, frame), coverScale(img, frame) * MAX_ZOOM);
  const k = s / v.scale;
  return clampView({ scale: s, x: ax - (ax - v.x) * k, y: ay - (ay - v.y) * k }, img, frame);
}

export function panBy(v: View, dx: number, dy: number, img: Size, frame: Size): View {
  return clampView({ ...v, x: v.x + dx, y: v.y + dy }, img, frame);
}

/** Zoom affiché, en % du zoom qui remplit le cadre. */
export const zoomPercent = (v: View, img: Size, frame: Size) => Math.round((v.scale / coverScale(img, frame)) * 100);

/** Plus petit zoom possible (image entière), en %. Arrondi par défaut pour que le curseur puisse l'atteindre. */
export const minZoomPercent = (img: Size, frame: Size) => Math.floor((containScale(img, frame) / coverScale(img, frame)) * 100);

/**
 * Position sur un axe, comme `object-position` en CSS : 0 = bord gauche (ou haut) de l'image calé sur celui du cadre,
 * 100 = bord droit (ou bas) calé. Null si l'image ne peut pas bouger sur cet axe.
 */
export function positionPercent(v: View, axis: 'x' | 'y', img: Size, frame: Size): number | null {
  const d = axis === 'x' ? frame.w - img.w * v.scale : frame.h - img.h * v.scale;
  if (Math.abs(d) < 0.5) return null;
  return Math.round(((axis === 'x' ? v.x : v.y) / d) * 100);
}

export function setPosition(v: View, axis: 'x' | 'y', percent: number, img: Size, frame: Size): View {
  const d = axis === 'x' ? frame.w - img.w * v.scale : frame.h - img.h * v.scale;
  return clampView({ ...v, [axis]: (d * clamp(percent, 0, 100)) / 100 }, img, frame);
}

/** Partie de l'image d'origine visible dans le cadre (pixels d'origine) et sa place dans le cadre (pixels de sortie). */
export function visibleArea(v: View, img: Size, frame: Size) {
  const dx = Math.max(0, v.x);
  const dy = Math.max(0, v.y);
  const dw = Math.min(frame.w, v.x + img.w * v.scale) - dx;
  const dh = Math.min(frame.h, v.y + img.h * v.scale) - dy;
  return {
    sx: (dx - v.x) / v.scale,
    sy: (dy - v.y) / v.scale,
    sw: dw / v.scale,
    sh: dh / v.scale,
    dx,
    dy,
    dw,
    dh,
  };
}

/** Vrai si l'image doit être agrandie (au-delà d'1 % : en dessous, la différence ne se voit pas). */
export const isUpscaled = (v: View) => v.scale > 1.01;

/** Vrai si l'image ne couvre pas tout le cadre (le fond se voit). */
export function showsBackground(v: View, img: Size, frame: Size): boolean {
  return v.x > 0.5 || v.y > 0.5 || v.x + img.w * v.scale < frame.w - 0.5 || v.y + img.h * v.scale < frame.h - 0.5;
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));

/** Rapport lisible : « 4:5 », « 16:9 », « 1,91:1 » (en français), « 1:2,5 » pour un format très haut. */
export function ratioLabel(w: number, h: number, locale: string): string {
  const g = gcd(w, h);
  const a = w / g;
  const b = h / g;
  if (a <= 21 && b <= 21) return `${a}:${b}`;
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  return w >= h ? `${nf.format(w / h)}:1` : `1:${nf.format(h / w)}`;
}

/** Côté de taille personnalisée ramené dans les bornes (entier). */
export function clampSide(n: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return clamp(Math.round(n), MIN_SIDE, MAX_SIDE);
}

/** Nom du fichier téléchargé : « photo-instagram-portrait-1080x1350.jpg ». */
export function outputFileName(original: string, slug: string | null, size: Size, ext: string): string {
  const base =
    original
      .replace(/\.[^./\\]+$/, '')
      .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_')
      .trim()
      .slice(0, 80) || 'image';
  return `${base}${slug ? `-${slug}` : ''}-${size.w}x${size.h}.${ext}`;
}
