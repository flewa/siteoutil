/** Propose le téléchargement d'un fichier généré dans le navigateur. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  // Laisser le temps au navigateur de lancer le téléchargement avant de libérer l'URL.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
