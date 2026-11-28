# Audits — Sudoku (28/11/2026)

Pages : `/en/sudoku/`, `/fr/sudoku/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec graine fixée (`crypto.getRandomValues` remplacé) : les tests recalculent la
même grille avec le même moteur et connaissent donc la solution.

## Moteur
- Résolution par masques de bits (case au moins de candidats d'abord) ; unicité vérifiée à chaque chiffre retiré.
- Difficulté : facile 40 chiffres et moyen 32, solubles par singletons ; difficile 27 et expert ≈ 23, qui demandent davantage.
  Mesure sur 30 graines : 30/30 faciles et moyennes solubles par singletons, 28/30 difficiles et 30/30 expertes non solubles par singletons.
- Génération : grille moyenne 0,7 ms en médiane, 6,8 ms au pire sur 300 graines ; expert 61 ms au pire sur 30.
- Grille du jour : graine tirée de la date locale, identique pour tous ce jour-là, sans serveur.

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur 375 × 667, le pavé de chiffres était sous la ligne de flottaison (grille de 317 px). | Niveau dans une liste déroulante sur la même ligne que le chrono ; grille à 38 % de la hauteur d'écran (253 px, cases de 28 px) ; boutons d'action sur une ligne. Tout tient dans 667 px (vérifié par test). Sur grand écran, pavé en 3 × 3 à droite de la grille. |
| 2 | Note | « elsewhere in the unit » : jargon. | « in that row, column or box ». |
| 3 | Note | Nouvelle grille pendant une partie : perte de progression. | Confirmation dans la page (pas de fenêtre modale), focus sur « Continuer cette grille ». Chaque niveau garde sa propre partie, changer de niveau ne perd rien. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 1.4.3 | Chiffre saisi (bleu) sur la case sélectionnée : 3,87:1 (clair) et 3,49:1 (sombre) ; rouge d'erreur sur « même chiffre » : 4,44:1. | Fonds allégés (7 / 14 / 20 %) : tous les chiffres ≥ 4,7:1 dans les deux thèmes. Sélection marquée aussi par un anneau. |

Vérifié conforme : `role="grid"` / `row` / `gridcell` avec focus itinérant (une seule case dans l'ordre de tabulation), `aria-selected`,
`aria-readonly` sur les chiffres donnés ; libellé de chaque case (« Row 3, column 5, 7 », « …, given », « …, notes 2 9 », « …, conflict ») ;
conflit signalé par la couleur **et** un anneau ; annonces (conflit, chiffre terminé, indice, notes, victoire) ; bouton Notes
`aria-pressed` ; chiffres du pavé ≥ 31 × 44 px ; chrono en pause quand la page est masquée. axe : 0 violation (EN clair, FR sombre,
avec notes affichées).

## Tests
32 tests Playwright : saisie, effacement, chiffre donné intouchable, flèches / Début / Fin, chiffre par touche physique (AZERTY sans Maj),
conflit et annonce, annuler, notes (affichage, libellé, effacées par un voisin), indice, grille pleine mais fausse puis résolue avec record,
pavé tactile, grille avec indice exclue des records, sauvegarde par niveau et reprise, sauvegarde corrompue, confirmation de nouvelle grille,
grille du jour (identique au calcul, celle de la veille remplacée), chrono en pause, français, axe, visibilité mobile, 320 px.
16 tests unitaires : structure, solveur, unicité, générateur reproductible, chaque niveau, difficulté croissante, conflits, notes,
encodage, temps.

## Relecture de code
- À chaque coup, les cases à notes reconstruisaient leurs 9 éléments : contenu reconstruit seulement s'il a changé.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/sudoku/ | 94 à 100 | 100 | 100 | 100 | 1,5 s | 0 | 30 à 280 ms |
| /fr/sudoku/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 40 à 50 ms |

Le TBT varie d'une mesure à l'autre (de 30 à 600 ms sur 7 mesures de la page anglaise) sans lien avec la page : le JavaScript n'en
représente que ≈ 90 ms, la génération n'a pas de pic (6,8 ms au pire), la mise en page mesurée sans JavaScript coûte autant que celle du
test de frappe, et la langue du navigateur n'y change rien. Écart attribué à la charge de la machine de mesure ; à revérifier sur la
version en ligne (PageSpeed Insights). JS de la page : 4,5 Ko compressés. Sitemap et hreflang vérifiés.
