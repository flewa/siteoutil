# Audits — Mots mêlés (01/12/2026)

Pages : `/en/word-search/`, `/fr/mots-meles/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre. Impression : PDF A4
produit par Edge (normal, avec solution, gros caractères).

## Choix
- 12 thèmes × 2 langues, listes **écrites dans chaque langue** (22 à 29 mots), vérifiées par tests : 3 à 13 lettres, pas de
  palindrome (un palindrome se lirait deux fois), pas de doublon, de quoi remplir le niveau difficile.
- Niveaux : Facile 10 × 10 (8 mots, → et ↓), Moyen 12 × 12 (12 mots, + diagonales montantes et descendantes), Difficile 13 × 13
  (16 mots, 8 directions). 13 et pas 15 au niveau difficile : 15 cases ne tiennent pas à 24 px sur un téléphone.
- Chaque mot apparaît **une seule fois** dans la grille (vérifié après remplissage ; un mot contenu dans un autre, même à l'envers,
  n'est jamais tiré avec lui). Remplissage selon la fréquence des lettres de la langue.
- Grille reproductible par graine : la partie gardée et l'impression redonnent exactement la même grille.
- Trois façons de sélectionner sans mode à activer : glisser, toucher la 1re puis la dernière lettre (alternative au glisser,
  WCAG 2.5.7), clavier (flèches + Entrée, Échap).
- En décembre, le thème par défaut est Noël (demande saisonnière visible dans les SERP).
- Impression : une feuille dédiée (`#ws-print`) construite au clic sur Imprimer **et** sur Ctrl + P (`beforeprint`), seule visible
  sur papier ; solution en page 2 (lettres des mots entourées et en gras, autres lettres en gris) ; gros caractères + 40 %.

## Défauts trouvés et corrigés
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | À 320 px, les cases du niveau difficile faisaient 19,8 px (WCAG 2.5.8 : 24 px). | Sous 24 rem, la grille déborde du cadre jusqu'à 2 px du bord : 24,2 px. Testé à 320 et 375 px. |
| 2 | Mineur | Sur ordinateur, le bas de la grille touchait le bord de l'écran (799 / 800 px). | Grille limitée à 58 % de la hauteur d'écran. |
| 3 | Mineur | Une première lettre choisie restait « en attente » après un changement de thème. | Sélection remise à zéro à chaque nouvelle grille. |
| 4 | Mineur | Après la fin de la partie, toucher une lettre annonçait encore « Début : … ». | Plus de sélection une fois la grille terminée. |
| 5 | **Majeur, tout le site** | Trouvé en passant : un caractère de contrôle invisible remplaçait les deux-points dans deux résumés français du registre (« …n'expirent jamais □ liens… » sur l'accueil et les cartes du QR code, depuis le commit du QR code). | Corrigé ; `check-build` refuse désormais tout caractère de contrôle dans les pages (vérifié : il signalait les 2 pages concernées). |

## Ergonomie
- Note : sur téléphone, la liste des mots est sous la grille (la grille prend toute la largeur pour garder des cases de 24 px).
- Note : glisser sur la grille sélectionne des lettres au lieu de faire défiler la page (`touch-action: none`, nécessaire au glisser) ;
  la grille occupe environ la moitié de l'écran, le reste de la page défile normalement.
- Le niveau difficile écrit des mots à l'envers ; le niveau facile n'en a jamais (testé sur chaque mot d'une grille).

## Accessibilité (WCAG 2.2 AA)
Vérifié conforme : grille ARIA (`role="grid"`, lignes, cases avec nom « Ligne 3, colonne 5 : K », « , trouvée »), une seule case
dans l'ordre de tabulation (tabindex mobile), focus visible, première lettre choisie en `aria-selected` + anneau ; mots trouvés
signalés par couleur **et** barré **et** case cochée dans la liste (texte caché « trouvé ») ; annonces (début de sélection, trouvé
avec progression, pas de mot ici, annulé, fin) ; listes Thème et Niveau avec libellés ; cibles ≥ 24 px ; 320 px sans défilement
horizontal. axe : 0 violation (clair et sombre, avec un mot trouvé et une lettre en attente). Chrono sans limite de temps (2.2.1 non concerné).

## Tests
32 tests unitaires (repli des accents, 24 listes, tirage sans mot contenu dans un autre, génération dans les 3 niveaux × 12 thèmes
× 2 langues avec chaque mot présent une seule fois et dans une direction permise, graine reproductible, sélection en ligne droite,
correspondance dans les deux sens). 11 scénarios Playwright × 2 appareils : grille prête à l'arrivée, Noël en décembre, glisser,
deux touchers (à l'envers), annulation et mauvaise ligne, clavier, partie complète + sauvegarde, niveau facile + nouvelle grille +
changement de thème, impression (feuille seule sur papier, solution, gros caractères, choix gardés), français, taille des cases + axe.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/word-search/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms | 68 Ko |
| /fr/mots-meles/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms | 69 Ko |

JS de l'outil : 4,3 Ko compressés (listes de mots de la langue dans la page, ≈ 3 Ko). Sitemap, hreflang, JSON-LD (VideoGame, FAQPage) vérifiés.
