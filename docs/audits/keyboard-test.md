# Audits — Test de clavier (28/11/2026)

Pages : `/en/keyboard-test/`, `/fr/test-clavier/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe (les sondes JS du skill ux-ui-audit restent bloquées dans cette session).

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Les ~100 libellés du clavier faisaient partie du texte de la page (lus par les lecteurs d'écran, indexés). | Dessin `aria-hidden` ; l'info existe en texte (compteurs, liste des touches non testées). |
| 2 | Majeur | Sur 375 × 667, les compteurs étaient sous la ligne de flottaison, derrière la consigne. | Compteurs juste sous le clavier, consigne après. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 2.1.1 / 2.1.4 | Hors zone de capture, Espace, flèches, Page préc./suiv. étaient bloqués : impossible de faire défiler au clavier. | Seules F1–F12 et les touches ouvrant un menu du navigateur sont bloquées hors zone ; la capture complète demande un clic sur le clavier. |
| 2 | 2.5.8 | Case « Pavé numérique » de 20 × 20 px (idem case « Réseau masqué » du QR code). | 24 × 24 px. |

Vérifié conforme : 2.1.2 (sortie Échap × 3, annoncée), 1.4.1 (testée = teinte + barre épaisse, double frappe = pointillés), 1.4.11, 4.1.3. axe : 0 violation (EN/FR, clair/sombre).

## Relecture de code
- `codes` vide avant la fin de l'initialisation asynchrone → compteur « 1 / 0 » possible. Corrigé.
- Sélecteur `[data-code]` sans `CSS.escape`. Corrigé.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/keyboard-test/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 0 ms |
| /fr/test-clavier/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 30 ms |

JS de la page : 5,7 Ko compressés.
