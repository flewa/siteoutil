# Audits — FreeCell (02/12/2026)

Pages : `/en/freecell/`, `/fr/freecell/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.

## Choix
- **Donnes identiques au FreeCell de Windows** (algorithme publié de Microsoft) : n° 1 à 1 000 000, vérifiées sur les donnes
  n° 1 et n° 617 ; champ numéro + « Recommencer ».
- Règles : déplacement de plusieurs cartes limité par les cases libres et colonnes vides (« supermove ») ; montée automatique
  des seules cartes **sûres** (as, 2, et cartes dont les plus petites de couleur opposée sont déjà montées).
- Table de jeu commune (`src/lib/cards/table.ts`, `src/components/CardTable.astro`) prévue aussi pour le Spider : glisser-déposer,
  toucher la carte puis la pile, double toucher = meilleur coup, et clavier.
- Annulation illimitée, partie, coups et chrono gardés ; message de victoire.

## Défauts trouvés et corrigés
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur téléphone, la table débordait à droite (dernière colonne et fondation coupées) : la largeur des cartes ignorait la marge intérieure. | Marges comptées ; test qui vérifie que la dernière colonne reste dans la table. |
| 2 | Accessibilité | axe (2.5.3) : le texte des cartes (« 6♠ ») ne figurait pas dans le nom des piles. | Cartes dessinées en contenu CSS, nom parlé complet sur la pile. |
| 3 | Mineur | Le numéro 0 était bloqué par la validation du navigateur sans message lisible ni `aria-invalid`. | Validation par le script, message écrit lié au champ. |
| 4 | Mineur | « 1 moves », « 1 cards ». | Pluriels avec `Intl.PluralRules`. |
| 5 | Note | Anneau du curseur clavier visible au chargement sur la première colonne. | Affiché seulement quand la pile a le focus clavier. |

## Accessibilité (WCAG 2.2 AA)
Vérifié conforme : chaque pile est un bouton nommé (« Colonne 1, 7 cartes, Valet de carreau, Roi de carreau… »), une seule pile
dans l'ordre de tabulation, flèches gauche / droite entre les piles, haut / bas pour prendre plus de cartes, Entrée pour prendre et
poser, Échap pour annuler ; annonces (« Vous tenez… », « Posé sur Case libre 1. », « Impossible de poser… », victoire) ; cartes
tenues signalées par un contour et un relief, pas seulement la couleur ; alternative au glisser (toucher-toucher, 2.5.7).
axe : 0 violation en clair et en sombre. 320 px sans défilement horizontal.

## Tests
11 tests unitaires (donnes n° 1 et 617, 52 cartes, suites, supermove, fondations et colonnes, déplacement et refus, montée sûre,
meilleur coup, victoire, relecture). 10 scénarios Playwright (un propre à la souris) : donne n° 1, toucher-toucher + annulation,
coup refusé, glisser-déposer, double-clic, clavier, victoire, numéro invalide + sauvegarde, français + table dans l'écran, axe + 320 px.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/freecell/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 10 ms | 70 Ko |
| /fr/freecell/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 10 ms | 71 Ko |

JS : 5,4 Ko compressés. Sitemap, hreflang, JSON-LD (VideoGame, FAQPage) vérifiés. Le Spider n'est pas fait : il remplace
temporairement ses liens « outils proches » par des outils en ligne.
