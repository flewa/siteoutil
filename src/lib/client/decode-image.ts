import { detectFormat, type InputFormat } from '~/lib/image-format';

const WORKER_URL = '/workers/heic-decoder.js';

export type DecodeErrorKind = 'unknown' | 'decode' | 'heic';

export class DecodeError extends Error {
  constructor(readonly kind: DecodeErrorKind) {
    super(kind);
  }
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
      p.reject(new DecodeError('decode'));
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
    for (const p of pending.values()) p.reject(new DecodeError('heic'));
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

async function decodeWithLibheif(file: Blob): Promise<ImageData> {
  const buffer = await file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const id = ++nextRequest;
    pending.set(id, { resolve, reject });
    heicWorker().postMessage({ id, buffer }, [buffer]);
  });
}

/** Format d'un fichier d'après ses premiers octets (null s'il n'est pas reconnu). */
export async function sniffFormat(file: Blob): Promise<InputFormat | null> {
  return detectFormat(new Uint8Array(await file.slice(0, 64).arrayBuffer()));
}

/**
 * Lit une image, orientation de la photo appliquée. Le navigateur lit lui-même la plupart des formats
 * (et le HEIC sur Safari) ; sinon le HEIC et l'AVIF passent par libheif dans un worker (`onHeic` prévient avant).
 */
export async function decodeImage(file: Blob, format: InputFormat | null, onHeic: () => void): Promise<ImageBitmap> {
  if (!format) throw new DecodeError('unknown');
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    if (format !== 'heic' && format !== 'avif') throw new DecodeError('decode');
  }
  onHeic();
  return createImageBitmap(await decodeWithLibheif(file));
}
