# Audits — Redimensionner une image pour les réseaux sociaux (29/11/2026)

Pages : `/en/social-media-image-resizer/`, `/fr/redimensionner-image-reseaux-sociaux/`. Viewports : 320 × 640, 375 × 667, 1280 × 800.
Clair et sombre. Méthode : captures et sondes (`probe-core`, `probe-heuristics`, `probe-ltr`) lancées par Playwright avec une image
ouverte (le panneau d'aperçu ne permet pas de choisir un fichier), Playwright + axe sous la **CSP de production**.

## Sources des tailles
Le skill `social-media-skills:platform-specs-and-validation` ne contient **pas** les dimensions d'image (il couvre la validation
des publications via WoopSocial). Tailles recoupées sur les pages d'aide et des guides à jour : `docs/specs/social-image-sizes.md`
(25 formats, 9 réseaux). **À revérifier en février 2027.** Un test unitaire vérifie que le tableau des deux pages suit exactement
les formats de l'outil (noms, tailles, rapports).

## Choix
- Zéro mode : le zoom va de « image entière » à 400 % du cadre rempli ; « Remplir le cadre » et « Image entière » en raccourcis.
- Export depuis l'image d'origine (l'aperçu utilise une copie de 2048 px au plus), réduction par moitiés successives pour éviter
  le grain ; fond flouté par agrandissement d'une miniature + `filter: blur` quand le navigateur le permet.
- Limite de poids du réseau (YouTube 2 Mo / 6 Mo, X 2 Mo, LinkedIn 8 Mo / 3 Mo) : qualité JPG baissée par paliers (92 → 60 %), dit à l'utilisateur.
- Décodage partagé avec le convertisseur (`src/lib/client/decode-image.ts`, HEIC via libheif) ; `formatBytes` et la détection
  de format déplacés dans `src/lib/`.

## Défauts trouvés et corrigés
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur 375 × 667, le bouton Télécharger était sous la ligne de flottaison après ouverture (listes empilées avec libellés au-dessus, boutons Remplir/Image entière avant le téléchargement). | Libellés à côté des listes sur téléphone, Télécharger + Changer d'image juste sous l'aperçu, défilement du strict nécessaire à l'ouverture. Testé : bouton et aperçu entièrement visibles (EN/FR, 375 × 667 et 1280 × 800). |
| 2 | Majeur | Après l'ouverture d'une image depuis le champ de fichier (masqué ensuite), le focus clavier repartait du haut de la page (WCAG 2.4.3). | Focus placé sur l'aperçu. Testé. |
| 3 | Mineur | Le rapport de 1200 × 630 était écrit « 1,91:1 » dans le tableau alors que l'outil affiche 1,9:1 (1200 / 630 = 1,905). | Tableau corrigé (« souvent appelé 1,91:1 » noté dans la spec). |
| 4 | Mineur | Deux fichiers choisis coup sur coup : un HEIC lent pouvait remplacer l'image choisie ensuite. | Seul le dernier fichier choisi est gardé. |
| 5 | Mineur | Si la création des copies réduites échouait (mémoire), l'image précédente devenait inutilisable. | Copies créées avant le remplacement. |
| 6 | Note | Lignes vides de la grille (messages, zone de dépôt) ajoutant des espaces sur téléphone. | Grille nommée seulement sur bureau. |
| 7 | Majeur | **Signalé par l'utilisateur après mise en ligne** : sur ordinateur, avant l'ouverture d'une image, zone de dépôt tassée à gauche et texte de confidentialité par-dessus les listes (zones de grille nommées appliquées sans la grille qui les définit, introduit par la correction 6). Les tests et captures ne couvraient l'état vide que sur téléphone. | Zones nommées seulement une fois l'image ouverte ; test de non-chevauchement avant/après ouverture, sur les deux appareils (il échouait avant la correction). |

## Ergonomie (sondes, 375 × 667 et 1280 × 800)
- 189 paires de couleurs mesurées, aucune sous le seuil (clair et sombre). Cibles : seules les radios visuellement masquées font
  moins de 24 px, leur libellé de 44 px est la vraie cible.
- 6 éléments interactifs sur le premier écran mobile, 14 sur bureau (indice de Hick 3,91, dans la norme).
- Note : la molette zoome quand le pointeur est sur l'aperçu (attendu d'un outil de recadrage) ; le reste de la page défile normalement.
- Note : sur téléphone, glisser sur l'aperçu déplace la photo, pas la page (`touch-action: none`) ; l'aperçu occupe 42 % de l'écran au plus.
- Outils proches : « Compteur de mots » et « Générateur de polices » ne sont pas encore en ligne ; ils sont remplacés par des outils en ligne (Convertisseur, QR code, Roue) jusqu’à leur sortie (règle commune à tout le site, voir getRelatedTools).

## Accessibilité (WCAG 2.2 AA)
Vérifié conforme : aperçu focusable (`role="group"`, nom et raccourcis via `aria-describedby`), flèches / + / − / 0 ; alternative au
glisser par curseurs Zoom, Position horizontale et verticale (2.5.7) avec `aria-valuetext` en %, axe sans marge désactivé ; boutons
Remplir / Image entière ; annonces (image ouverte avec sa taille, avertissement d'agrandissement une seule fois, fichier téléchargé
avec poids et éventuelle baisse de qualité, chargement HEIC) ; erreurs en `role="alert"`, écrites en toutes lettres ; bouton
`aria-busy` pendant la création ; canevas masqué aux lecteurs d'écran, la zone utilisée étant décrite en texte ; 320 px sans
défilement horizontal. axe : 0 violation (page vide, image ouverte avec avertissement, clair et sombre).

## Tests
21 tests unitaires (géométrie du cadrage, zoom autour d'un point, position façon `object-position`, zone utilisée, rapports,
bornes, noms de fichier, formats, cohérence du tableau EN/FR). 19 scénarios Playwright × 2 appareils : fichier aux pixels exacts
avec couleurs relues dans le fichier téléchargé, curseur de position, cadrage gardé par format, image entière sur fond couleur et
flouté, transparence (gardée en PNG, fond en JPG), clavier, glisser + molette, pincement à deux doigts, dépôt sur l'aperçu,
« Changer d'image », focus, agrandissement, taille personnalisée bornée, limite de 2 Mo de YouTube (PNG trop lourd signalé,
JPG sous la limite), réglages mémorisés, **HEIC réel sous CSP de production**, fichier non image, repères, français, axe, 320 px.
Suite complète du site : 347 tests verts.

## Relecture de code
Corrections 4 et 5 ci-dessus ; `setPointerCapture` protégé ; anciennes copies réduites libérées.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/social-media-image-resizer/ | 100 | 100 | 100 | 100 | 1,7 s | 0 | 0 ms | 74 Ko |
| /fr/redimensionner-image-reseaux-sociaux/ | 100 | 100 | 100 | 100 | 1,7 s | 0 | 0 ms | 75 Ko |

JS de l'outil : 6,6 Ko compressés (+ 0,6 Ko zone de dépôt). Décodeur HEIC chargé seulement au premier HEIC. Sitemap et hreflang vérifiés.
