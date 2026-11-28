# Audits — Test de temps de réaction (28/11/2026)

Pages : `/en/reaction-time-test/`, `/fr/test-temps-de-reaction/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec une horloge simulée et arrêtée, tirage aléatoire fixé (attente de 2 s).

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Après un essai, le compteur indiquait déjà « 2 / 5 » à côté du temps de l'essai 1 : on ne savait plus à quel essai correspondait le chiffre. | Le compteur montre l'essai qui vient d'être mesuré, puis passe au suivant au départ de l'attente. |
| 2 | Note | En thème sombre, la zone d'attente (#12151c) se distingue peu de la zone au repos (#181c25). | Gardé : le texte change (« Wait for green… ») et le seul changement qui compte, le signal vert, est très net (10,5:1 en luminosité). |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 2.4.7 / 1.4.11 | Pendant l'attente, l'anneau de focus passait en bleu clair « sur média », alors qu'il est dessiné à l'extérieur de la zone, sur le fond clair de la page (≈ 2,2:1). | Règle retirée : anneau standard, 6,5:1 (clair) et 7,8:1 (sombre). |

Vérifié conforme : le signal ne repose pas sur la couleur seule (1.4.1) : fond sombre → vert très clair (10,5:1 entre les deux) et texte
« Click! » ; texte sur vert 10:1, texte sur fond d'attente 18:1 ; un seul changement d'écran par essai, pas de clignotement (2.3.1) ;
signal, essais, « trop tôt » et résultat annoncés par la zone d'annonce ; zone de clic `button` avec consigne liée ; Échap arrête la série ;
essai mis en pause si la page est masquée ; limite de temps essentielle à l'activité (exception de 2.2.1), sans pénalité pour un clic
trop tôt. axe : 0 violation (EN clair, FR sombre) au repos, pendant l'attente, au signal et après le résultat.

## Tests
22 tests Playwright : série complète, verrou, nouvelle meilleure moyenne, meilleure moyenne conservée, trop tôt (signal annulé, essai
repris), clavier, Échap, page masquée, valeur stockée invalide, effacement, appui tactile, signal annoncé, français, axe à chaque état,
320 px. 8 tests unitaires (délai, statistiques, plage, meilleure moyenne).

## Relecture de code
- Gestion des appuis (souris, doigt, clavier, lecteur d'écran) factorisée avec le test CPS dans `src/lib/client/hit-input.ts`.
- Accès à localStorage protégé, dupliqué dans les deux outils, factorisé dans `src/lib/client/storage.ts`.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/reaction-time-test/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms |
| /fr/test-temps-de-reaction/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms |

JS de la page : ≈ 2 Ko compressés. Sitemap et hreflang (en, fr, x-default) vérifiés.
