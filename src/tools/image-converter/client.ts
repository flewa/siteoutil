import { zipSync } from 'fflate';
import { announce } from '~/lib/client/announce';
import { downloadBlob } from '~/lib/client/download';
import { readStored, writeStored } from '~/lib/client/storage';
import {
  DEFAULT_QUALITY,
  MAX_PIXELS,
  OUTPUT_MIME,
  clampQuality,
  detectFormat,
  formatBytes,
  outputName,
  sizeChange,
  uniqueNames,
  type InputFormat,
  type OutputFormat,
} from './logic';

const SETTINGS_KEY = 'image-converter:settings';
const WORKER_URL = '/workers/heic-decoder.js';

type State = 'waiting' | 'working' | 'done' | 'error';
type ErrorKind = 'unknown' | 'decode' | 'tooLarge' | 'heic' | 'encode';

class ConvertError extends Error {
  constructor(
    readonly kind: ErrorKind,
    readonly mp = 0,
  ) {
    super(kind);
  }
}

interface Item {
  file: File;
  el: HTMLLIElement;
  state: State;
  blob?: Blob;
  url?: string;
  /** Format reconnu une fois pour toutes (null si illisible). */
  format?: InputFormat | null;
}

/* ---------------- Décodeur HEIC (worker chargé à la demande) ---------------- */
let worker: Worker | null = null;
let nextRequest = 0;
const pending = new Map<number, { resolve: (d: ImageData) => void; reject: (e: Error) => void }>();

function heicWorker(): Worker {
  if (worker) return worker;
  worker = new Worker(WORKER_URL);
  worker.onmessage = (e: MessageEvent<{ id: number; width?: number; height?: number; data?: ArrayBuffer; error?: string }>) => {
    const { id, width, height, data, error } = e.data;
    const p = pending.get(id);
    if (!p) return;
    pending.delete(id);
    if (error || !data || !width || !height) {
      p.reject(new ConvertError('decode'));
      // Un fichier abîmé peut laisser le module WebAssembly hors d'usage : le fichier suivant aura un worker neuf.
      if (pending.size === 0) {
        worker?.terminate();
        worker = null;
      }
    } else {
      p.resolve(new ImageData(new Uint8ClampedArray(data), width, height));
    }
  };
  worker.onerror = () => {
    // Script ou WebAssembly introuvable : toutes les demandes en cours échouent, on réessaiera au prochain fichier.
    for (const p of pending.values()) p.reject(new ConvertError('heic'));
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

async function decodeWithLibheif(file: File): Promise<ImageData> {
  const buffer = await file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const id = ++nextRequest;
    pending.set(id, { resolve, reject });
    heicWorker().postMessage({ id, buffer }, [buffer]);
  });
}

/* ---------------- Conversion ---------------- */
async function decode(item: Item, onHeic: () => void): Promise<ImageBitmap> {
  if (item.format === undefined) {
    item.format = detectFormat(new Uint8Array(await item.file.slice(0, 64).arrayBuffer()));
  }
  const format = item.format;
  if (!format) throw new ConvertError('unknown');
  try {
    // Le navigateur lit lui-même la plupart des formats (et le HEIC sur Safari), orientation de la photo comprise.
    return await createImageBitmap(item.file, { imageOrientation: 'from-image' });
  } catch {
    if (format !== 'heic' && format !== 'avif') throw new ConvertError('decode');
  }
  onHeic();
  const data = await decodeWithLibheif(item.file);
  return createImageBitmap(data);
}

async function encode(bitmap: ImageBitmap, format: OutputFormat, quality: number): Promise<Blob> {
  const { width, height } = bitmap;
  if (width * height > MAX_PIXELS) throw new ConvertError('tooLarge', Math.round((width * height) / 1e6));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new ConvertError('tooLarge', Math.round((width * height) / 1e6));
  if (format === 'jpeg') {
    // Le JPG n'a pas de transparence : fond blanc plutôt que noir.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(bitmap, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, OUTPUT_MIME[format], quality / 100));
  // Libère la mémoire du canevas tout de suite (utile sur téléphone avec beaucoup de photos).
  canvas.width = canvas.height = 0;
  if (!blob) throw new ConvertError('encode');
  return blob;
}

export function initImageConverter(root: HTMLElement): void {
  const str = JSON.parse(root.dataset.strings ?? '{}') as Record<string, string>;
  const locale = root.dataset.locale ?? 'en';
  const fmt = (key: string, vars: Record<string, string | number> = {}) =>
    (str[key] ?? key).replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
  const $ = <T extends Element = HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const pct = new Intl.NumberFormat(locale, { style: 'percent', signDisplay: 'exceptZero' });

  const list = $<HTMLUListElement>('[data-conv-list]');
  const bulk = $('[data-conv-bulk]');
  const zipBtn = $<HTMLButtonElement>('[data-conv-zip]');
  const zipLabel = $('[data-conv-zip-label]');
  const radios = [...root.querySelectorAll<HTMLInputElement>('input[name="conv-format"]')];
  const formatHint = $('[data-conv-format-hint]');
  const qualityField = $('[data-conv-quality-field]');
  const quality = $<HTMLInputElement>('[data-conv-quality]');
  const qualityOut = $('[data-conv-quality-out]');
  const fileInput = root.querySelector<HTMLInputElement>('input[type="file"]')!;

  let format: OutputFormat = 'jpeg';
  let items: Item[] = [];
  let running = false;
  let heicAnnounced = false;

  /* ---------------- Réglages ---------------- */
  try {
    const saved = JSON.parse(readStored(SETTINGS_KEY) ?? 'null') as { format?: unknown; quality?: unknown } | null;
    if (saved?.format === 'png' || saved?.format === 'jpeg') format = saved.format;
    if (typeof saved?.quality === 'number') quality.value = String(clampQuality(saved.quality));
  } catch {
    /* réglages illisibles : valeurs par défaut */
  }

  function renderSettings() {
    for (const r of radios) r.checked = r.value === format;
    formatHint.textContent = str[`formatHint.${format}`]!;
    qualityField.hidden = format !== 'jpeg';
    qualityOut.textContent = fmt('qualityValue', { v: quality.value });
  }

  function saveSettings() {
    writeStored(SETTINGS_KEY, JSON.stringify({ format, quality: Number(quality.value) }));
  }

  function settingsChanged() {
    saveSettings();
    // Les images déjà converties le sont de nouveau avec les nouveaux réglages.
    for (const item of items) {
      if (item.state === 'error' && item.format === null) continue;
      release(item);
      item.state = 'waiting';
      setStatus(item, str['state.waiting']!);
      renderItem(item);
    }
    void run();
  }

  for (const r of radios) {
    r.addEventListener('change', () => {
      if (!r.checked || (r.value !== 'jpeg' && r.value !== 'png')) return;
      format = r.value;
      renderSettings();
      settingsChanged();
    });
  }
  quality.addEventListener('input', () => (qualityOut.textContent = fmt('qualityValue', { v: quality.value })));
  // « change » : une seule reconversion quand on lâche le curseur, pas à chaque cran.
  quality.addEventListener('change', () => {
    if (format === 'jpeg') settingsChanged();
    else saveSettings();
  });

  /* ---------------- Liste ---------------- */
  function release(item: Item) {
    if (item.url) URL.revokeObjectURL(item.url);
    item.url = undefined;
    item.blob = undefined;
  }

  function renderItem(item: Item) {
    const { el, file } = item;
    const name = outputName(file.name, format);
    el.classList.toggle('is-error', item.state === 'error');
    el.setAttribute('aria-busy', String(item.state === 'working' || item.state === 'waiting'));
    const thumb = el.querySelector<HTMLImageElement>('.thumb')!;
    if (item.url) {
      thumb.src = item.url;
      thumb.alt = fmt('preview', { name });
    } else {
      thumb.removeAttribute('src');
      thumb.alt = '';
    }
    const link = el.querySelector<HTMLAnchorElement>('[data-download]')!;
    link.hidden = item.state !== 'done';
    if (item.url) {
      link.href = item.url;
      link.download = name;
      link.setAttribute('aria-label', fmt('downloadName', { name }));
    }
    renderBulk();
  }

  function setStatus(item: Item, text: string) {
    item.el.querySelector('.status')!.textContent = text;
  }

  function renderBulk() {
    const ready = items.filter((i) => i.state === 'done').length;
    list.hidden = items.length === 0;
    bulk.hidden = items.length === 0;
    zipBtn.hidden = ready < 2;
    zipLabel.textContent = fmt('downloadAll', { n: ready });
  }

  function addFiles(files: File[]) {
    for (const file of files) {
      const el = document.createElement('li');
      el.innerHTML = `
        <img class="thumb" alt="" decoding="async" width="64" height="64">
        <div><p class="name"></p><p class="status"></p></div>
        <div class="actions">
          <a class="btn btn--primary" data-download hidden></a>
          <button class="btn btn--quiet" type="button" data-remove></button>
        </div>`;
      el.querySelector('.name')!.textContent = file.name;
      const link = el.querySelector<HTMLAnchorElement>('[data-download]')!;
      link.textContent = str.download!;
      const remove = el.querySelector<HTMLButtonElement>('[data-remove]')!;
      remove.textContent = str.remove!;
      remove.setAttribute('aria-label', fmt('removeName', { name: file.name }));
      const item: Item = { file, el, state: 'waiting' };
      remove.addEventListener('click', () => removeItem(item));
      list.append(el);
      items.push(item);
      setStatus(item, str['state.waiting']!);
      renderItem(item);
    }
    void run();
  }

  function removeItem(item: Item) {
    const index = items.indexOf(item);
    release(item);
    item.el.remove();
    items = items.filter((i) => i !== item);
    renderBulk();
    // Le focus va à l'image suivante (ou précédente), sinon au bouton de choix de fichiers.
    const next = items[index] ?? items[index - 1];
    (next?.el.querySelector<HTMLElement>('[data-remove]') ?? fileInput).focus();
  }

  /* ---------------- File d'attente : une image à la fois ---------------- */
  async function run() {
    if (running) return;
    running = true;
    let converted = 0;
    let lastName = '';
    try {
      for (;;) {
        const item = items.find((i) => i.state === 'waiting');
        if (!item) break;
        item.state = 'working';
        setStatus(item, str['state.working']!);
        renderItem(item);
        const target = format;
        const q = Number(quality.value);
        try {
          const bitmap = await decode(item, () => {
            setStatus(item, str['state.loadingHeic']!);
            // Quelques secondes la première fois : on le dit aussi aux lecteurs d'écran, une seule fois.
            if (!heicAnnounced) announce(str['state.loadingHeic']!);
            heicAnnounced = true;
          });
          let blob: Blob;
          try {
            blob = await encode(bitmap, target, q);
          } finally {
            bitmap.close();
          }
          // Retirée de la liste ou réglages changés pendant la conversion : résultat ignoré.
          if (!items.includes(item) || item.state !== 'working' || target !== format || q !== Number(quality.value)) continue;
          item.blob = blob;
          item.url = URL.createObjectURL(blob);
          item.state = 'done';
          const change = sizeChange(item.file.size, blob.size) / 100;
          setStatus(item, fmt('state.done', { from: formatBytes(item.file.size, locale), to: formatBytes(blob.size, locale), change: pct.format(change) }));
          converted++;
          lastName = item.file.name;
        } catch (err) {
          if (!items.includes(item)) continue;
          const e = err instanceof ConvertError ? err : new ConvertError('decode');
          item.state = 'error';
          setStatus(item, fmt('state.error', { reason: fmt(`error.${e.kind}`, { mp: e.mp }) }));
          announce(fmt('announceError', { name: item.file.name }));
        }
        renderItem(item);
      }
    } finally {
      running = false;
    }
    if (converted === 1) announce(fmt('announceDone', { name: lastName }));
    else if (converted > 1) announce(str.announceAllDone!);
  }

  /* ---------------- Actions groupées ---------------- */
  zipBtn.addEventListener('click', async () => {
    const ready = items.filter((i) => i.state === 'done' && i.blob);
    if (ready.length === 0) return;
    const names = uniqueNames(ready.map((i) => outputName(i.file.name, format)));
    const entries: Record<string, [Uint8Array, { level: 0 }]> = {};
    for (const [k, item] of ready.entries()) {
      // JPG et PNG sont déjà compressés : on les range tels quels (niveau 0), c'est instantané.
      entries[names[k]!] = [new Uint8Array(await item.blob!.arrayBuffer()), { level: 0 }];
    }
    downloadBlob(new Blob([zipSync(entries)], { type: 'application/zip' }), str.zipName!);
  });

  $('[data-conv-clear]').addEventListener('click', () => {
    for (const item of items) release(item);
    items = [];
    list.replaceChildren();
    renderBulk();
    fileInput.focus();
    announce(str.announceCleared!);
  });

  root.addEventListener('filedrop', (e) => addFiles((e as CustomEvent<{ files: File[] }>).detail.files));

  quality.value = String(clampQuality(Number(quality.value) || DEFAULT_QUALITY));
  renderSettings();
}
