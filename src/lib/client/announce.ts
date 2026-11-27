/** Lit un message aux lecteurs d'écran via la zone #announcer de BaseLayout. */
export function announce(message: string): void {
  const region = document.getElementById('announcer');
  if (!region) return;
  // Vider puis remplir au tour suivant : le même message répété est bien relu.
  region.textContent = '';
  requestAnimationFrame(() => {
    region.textContent = message;
  });
}
