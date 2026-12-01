# Audits — Piano virtuel (01/12/2026)

Pages : `/en/virtual-piano/`, `/fr/piano-virtuel/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.

## Choix
- Son **synthétisé** (Web Audio : onde riche en harmoniques, filtre qui s'assombrit, décroissance plus longue dans les graves,
  compresseur pour les accords) : aucun échantillon à télécharger, page de 67 Ko. Limite honnête dans la page : ne remplace pas
  un vrai piano. 24 voix au plus.
- Nombre de touches selon la largeur (7 à 21 blanches, ≥ 35 px chacune) : 3 octaves sur ordinateur (C3–B5), une octave et plus
  sur téléphone ; boutons d'octave.
- Clavier d'ordinateur par **position physique** (`KeyboardEvent.code`) : rangée du milieu = blanches, rangée du dessus = noires,
  centré sur le do du milieu. Lettres affichées selon la disposition réelle (`navigator.keyboard.getLayoutMap`, Chromium), sinon
  QWERTY (anglais) / AZERTY (français). Pas de note quand le focus est dans un champ.
- Pédale de sustain : Espace maintenu, ou bouton à bascule (`aria-pressed`).
- **Mode chanson** : 6 airs du domaine public (Twinkle / Ah ! vous dirai-je, maman ; Frère Jacques ; Au clair de la lune ;
  Hymne à la joie ; Joyeux anniversaire ; Jingle Bells / Vive le vent), la touche suivante s'allume (couleur **et** anneau),
  « Note suivante » annoncée, avance à son rythme, la chanson entière est mise à l'écran quand elle y tient.
- Notation : C4 en anglais, **do 3** en français (convention française, expliquée en FAQ).

## Défauts trouvés et corrigés
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur ordinateur, le clavier d'ordinateur commençait au do 2 (C3) : on ne pouvait pas jouer « Twinkle » (do 3 à la 3) aux lettres. | Do de base calé sur le milieu du clavier affiché (C4 sur grand écran). |
| 2 | Majeur | Sur téléphone, le titre de chanson le plus long (« Ah ! vous dirai-je, maman (Twinkle Twinkle) ») élargissait l'outil au-delà de l'écran. | Liste bornée à la largeur ; test qui vérifie que liste, leçon et clavier restent dans l'outil. |
| 3 | Mineur | Choisir « Au clair de la lune » sur téléphone n'affichait pas le sol grave avant qu'il soit demandé. | La chanson entière est mise à l'écran dès qu'elle y tient. |
| 4 | Accessibilité | Touches noires de 22 px de large à 320 px (WCAG 2.5.8 : 24 px). | Noires à 68 % d'une blanche : 25 px à 320 px. |
| 5 | Note | Tableaux des touches de 14 colonnes : trop larges sur téléphone. | Tableaux retournés (2 colonnes). |

## Accessibilité (WCAG 2.2 AA)
Vérifié conforme : clavier du piano en groupe nommé avec aide liée, une seule touche dans l'ordre de tabulation, flèches /
Début / Fin pour se déplacer, Entrée pour jouer (tenue tant qu'Entrée est enfoncée), activation par lecteur d'écran = note
courte ; chaque touche nommée (« C sharp 4 », « do dièse 3 »), étiquettes visibles cachées aux lecteurs d'écran (doublon) ;
étendue des touches annoncée au changement d'octave ; pédale en bouton bascule ; note suivante en zone `aria-live` ; message
écrit si le navigateur ne sait pas produire de son ; relâche de toutes les notes si la fenêtre perd le focus. axe : 0 violation
(clair, sombre, mode chanson). Cibles ≥ 24 px ; 320 px sans défilement horizontal.

## Tests
7 tests unitaires (fréquences, noms EN / FR, touches noires, disposition du clavier, correspondance des rangées, chansons dans
la tessiture). 9 scénarios Playwright (dont 2 propres à un appareil) : fréquence jouée au clic (oscillateurs instrumentés),
clavier d'ordinateur (blanche, noire, fa suivant, pas de note dans un champ), octaves, pédale (bouton et Espace), chanson
complète jusqu'au message de fin, focus et Entrée, français (do 3, lettres AZERTY, réglage gardé), téléphone (clavier visible,
touches ≥ 36 px, chanson mise à l'écran, rien ne déborde), axe + 320 px.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/virtual-piano/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 70 ms | 67 Ko |
| /fr/piano-virtuel/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 70 ms | 67 Ko |

JS de l'outil : 4,3 Ko compressés. Sitemap, hreflang, JSON-LD (WebApplication, FAQPage) vérifiés.
