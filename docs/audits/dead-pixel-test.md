# Audits — Test de pixels morts (28/11/2026)

Pages : `/en/dead-pixel-test/`, `/fr/test-pixels-morts/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures (page et plein écran), texte de la page, Playwright + axe.

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur écran tactile, les commandes s'effaçaient et un appui changeait de couleur : impossible de trouver « Terminer ». | Commandes masquées → le premier appui les affiche ; seule la souris les réveille en bougeant. |
| 2 | Note | La consigne parlait des flèches et d'Échap même sur téléphone. | Partie clavier masquée sur écran tactile. |
| 3 | Note | Position affichée « Blanc · 2 sur 9 » (séparateur décoratif). | « Blanc (2 sur 9) ». |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 4.1.3 | Changement de couleur au clavier non annoncé (seul le nom du dialogue changeait ; l'annonceur global est inerte pendant le test). | Position dans une zone `aria-live`. |
| 2 | 1.3.1 | Avertissement de clignotement non relié au bouton du réparateur. | `aria-describedby`. |
| 3 | 2.4.3 | Échap en plein écran : le navigateur remettait le focus sur l'écran de test caché. | Focus rendu au bouton d'origine après la sortie du plein écran. |

Vérifié conforme : 2.3.1 (carré de 64 px, sous le seuil de flash, avertissement avant lancement), 2.2.2 (arrêt par Échap ou bouton),
2.5.7 (déplacement aux flèches), page inerte et `aria-modal` pendant le test, barre lisible sur toutes les couleurs. axe : 0 violation.

## Relecture de code
- `inert` retiré de tous les éléments à la fermeture → seulement ceux que l'outil avait rendus inertes (test ajouté).
- `pointercancel` non géré pendant le glisser au doigt. Corrigé.
- Couleurs en dur dans la barre → jetons `--color-media-bg`, `--color-on-media-strong`.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/dead-pixel-test/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 0 ms |
| /fr/test-pixels-morts/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 0 ms |

JS de la page : 1,9 Ko compressés.
