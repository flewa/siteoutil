/**
 * Appelle `onHit` à chaque appui sur `el`, le plus tôt possible et une seule fois par appui :
 * - souris : `mousedown`, émis pour chaque bouton (pointerdown ne l'est pas si un autre bouton est encore enfoncé) ;
 * - doigt et stylet : `pointerdown`, avec preventDefault pour supprimer le mousedown d'émulation qui suivrait ;
 * - clavier : Espace ou Entrée, sans la répétition automatique ;
 * - activation sans pointeur ni touche (lecteur d'écran) : `click` avec detail = 0.
 * Le menu contextuel et le défilement automatique du clic du milieu sont bloqués sur l'élément.
 */
export function onHit(el: HTMLElement, onHit: () => void): void {
  /** Un appui clavier vient d'être compté : le « click » qu'il déclenche ne doit pas compter une 2e fois. */
  let keyHit = false;

  el.addEventListener('mousedown', (e) => {
    if (e.button === 1) e.preventDefault();
    onHit();
  });
  el.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    onHit();
  });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    keyHit = true;
    if (!e.repeat) onHit();
  });
  el.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') setTimeout(() => (keyHit = false), 0);
  });
  // Touche relâchée ailleurs (le focus est parti) : le keyup ne viendra jamais ici.
  el.addEventListener('blur', () => (keyHit = false));
  el.addEventListener('click', (e) => {
    if (e.detail !== 0 || keyHit) return;
    onHit();
  });
}
