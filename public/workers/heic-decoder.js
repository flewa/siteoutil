/*
 * Décodage HEIC/HEIF hors du fil principal, avec libheif (WebAssembly, LGPL-3.0, voir /vendor/libheif/LICENSE.txt).
 * Message reçu : { id, buffer } ; réponse : { id, width, height, data } (pixels RGBA) ou { id, error }.
 */
/* global libheif */
self.importScripts('/vendor/libheif/libheif.js');

let ready = null;
function load() {
  if (!ready) {
    ready = new Promise((resolve, reject) => {
      // onRuntimeInitialized peut être appelé pendant l'appel à libheif() lui-même (WebAssembly déjà prêt) :
      // on ne résout qu'une fois le module retourné.
      let lib = null;
      let initialized = false;
      try {
        lib = libheif({
          locateFile: (file) => '/vendor/libheif/' + file,
          onRuntimeInitialized: () => {
            initialized = true;
            if (lib) resolve(lib);
          },
          onAbort: (why) => reject(new Error(String(why))),
        });
        if (initialized) resolve(lib);
      } catch (err) {
        reject(err);
      }
    });
  }
  return ready;
}

self.onmessage = async (event) => {
  const { id, buffer } = event.data;
  try {
    const lib = await load();
    const decoder = new lib.HeifDecoder();
    const images = decoder.decode(new Uint8Array(buffer));
    if (!images || images.length === 0) throw new Error('empty');
    // L'image principale vient en premier ; les autres sont des vignettes ou des variantes.
    const image = images[0];
    const width = image.get_width();
    const height = image.get_height();
    const pixels = await new Promise((resolve, reject) => {
      image.display({ data: new Uint8ClampedArray(width * height * 4), width, height }, (out) =>
        out ? resolve(out.data) : reject(new Error('decode')),
      );
    });
    for (const img of images) img.free && img.free();
    self.postMessage({ id, width, height, data: pixels.buffer }, [pixels.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};
