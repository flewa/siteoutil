# Audits — Mahjong solitaire (01/12/2026)

Pages : `/en/mahjong-solitaire/`, `/fr/mahjong-solitaire/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.

## Choix
- Deux dispositions : **Tortue** classique (144 tuiles, 5 couches, jeu complet de 144 tuiles) par défaut sur grand écran,
  **Pyramide** (56 tuiles, 6 de large) par défaut sur téléphone : en portrait, la Tortue donnerait des tuiles de 21 px.
- Donnes **toujours solubles** : construites à l'envers (on retire des paires libres d'un plateau plein en leur donnant la même
  figure). Vérifié par un solveur exhaustif sur 25 donnes de Pyramide. Le mélange redonne une position soluble avec les tuiles
  restantes.
- Règles : tuile libre si rien n'est posé dessus et si son côté gauche ou droit est dégagé ; fleurs entre elles, saisons entre elles.
- Indice, annulation sans limite, mélange (l'historique repart de zéro), chrono en pause quand l'onglet est caché, partie gardée.
- Tuiles dessinées en texte (chiffres et caractères chinois 筒 索 萬 東 南 西 北 中 發 白, ✿ ☼), couleurs à ≥ 4,5:1 sur ivoire ;
  tuiles bloquées un peu plus sombres. Taille calculée pour que le plateau tienne sous son bord haut dans le premier écran.

## Défauts trouvés et corrigés
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Bloquant | Tuiles de 102 px de haut au lieu de 59 sur ordinateur, rangées superposées : le `padding` en % se calcule sur la largeur du plateau, pas de la tuile. | Marges internes en fonction de la taille de tuile. |
| 2 | Majeur | Les couches hautes débordaient au-dessus du plateau (décalage négatif). | Couches basses décalées vers le bas et la droite, plateau dimensionné en conséquence. |
| 3 | Majeur | Sur téléphone, le bas de la Pyramide sortait de l'écran (335–750 px sur 667). | Hauteur disponible mesurée sous le bord haut du plateau. Testé : plateau entièrement visible, tuiles ≥ 24 px. |
| 4 | Accessibilité | axe (2.5.3 Label in Name) : le texte visible « 5萬 » ne figurait pas dans le nom « Characters 5 ». | Signes dessinés en contenu CSS (décor), nom parlé seul en `aria-label`. |
| 5 | Mineur | « Vent d'est choisie » (accord). | « Tuile choisie : Vent d'est. » |

## Accessibilité (WCAG 2.2 AA)
Vérifié conforme : seules les tuiles **libres** sont exposées (boutons nommés « Bambous 7 », « Dragon rouge », `aria-pressed`
pour la tuile choisie) ; les tuiles bloquées ou retirées sont cachées aux lecteurs d'écran ; une seule tuile dans l'ordre de
tabulation, flèches pour aller à la tuile libre la plus proche dans une direction, Entrée pour choisir, Échap pour désélectionner ;
messages écrits (tuile bloquée, paire refusée, indice, blocage, victoire) en `role="status"` ; retrait annoncé avec le nombre de
tuiles restantes ; indice signalé par un pointillé (pas seulement la couleur). axe : 0 violation en clair et en sombre (avec
un indice affiché). Cibles ≥ 24 px ; 320 px sans défilement horizontal.

## Tests
6 tests unitaires (jeu complet, dispositions sans doublon et sans tuile en l'air, règle de liberté, **solubilité vérifiée par
solveur**, Tortue avec 4 exemplaires de chaque figure, mélange soluble avec les mêmes figures). 9 scénarios Playwright × 2
appareils : disposition selon l'écran, indice + paire + annulation, tuile bloquée et paire refusée, **Pyramide vidée en entier**
(indice, mélange au besoin), mélange, clavier, sauvegarde, noms français + plateau visible sur téléphone, axe + 320 px.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/mahjong-solitaire/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 30 ms | 68 Ko |
| /fr/mahjong-solitaire/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 30 ms | 68 Ko |

JS de l'outil : 3,7 Ko compressés. Sitemap, hreflang, JSON-LD (VideoGame, FAQPage) vérifiés.
