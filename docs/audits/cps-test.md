# Audits — Test CPS (28/11/2026)

Pages : `/en/cps-test/`, `/fr/test-cps/`. Viewports : 320 × 640, 375 × 667, 375 × 812, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec une horloge simulée et arrêtée.

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | « 1 clicks per second » / « 1 clics par seconde » : le score n'avait pas de pluriel. | Pluriel par `Intl.PluralRules` (en français, « 1,5 clic par seconde » est correct). Test ajouté. |
| 2 | Note | Le CPS en direct affichait 2 décimales qui sautent à chaque image (« 1.63 »). | Une décimale en direct, deux pour le résultat. |
| 3 | Note | Au chargement, le HTML affichait « 5.0 s » et « 0 » en français, puis « 5,0 s » et « 0,0 » une fois le script lancé. | Mêmes formats `Intl` côté serveur et client. |
| 4 | Note | Sur 375 × 667, le détail du résultat (comparaison, régularité) est sous la ligne de flottaison. | Gardé : le CPS s'affiche dans la zone de clic et le chiffre en direct reste visible ; la zone est entièrement utilisable sans défiler. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 2.3.3 (bonne pratique) | Petite animation à chaque clic. | Supprimée avec `prefers-reduced-motion`. |

Vérifié conforme : radios natives dans un `fieldset` (flèches, nom « 5 seconds » contenant le libellé visible « 5 s »), zone de clic
`button` avec consigne liée par `aria-describedby`, focus visible (anneau 3 px décalé, hors de la zone bleue), résultat lu par la zone
d'annonce, compteurs en direct volontairement non annoncés (un message par clic serait inutilisable), barres `aria-hidden` doublées
d'un texte (seconde la plus rapide / la plus lente), focus remis sur la zone quand « Effacer les records » disparaît, Échap arrête le test.
Limite de temps : essentielle à l'activité (exception de 2.2.1), avec une durée au choix jusqu'à 60 s.
axe : 0 violation (EN clair, FR sombre, au repos et après un résultat).

## Comportement vérifié dans le navigateur
Clics gauche et droit, Espace, Entrée, Échap. Une fois, lors d'une série d'actions automatisées dans le panneau de navigation,
un record incohérent (11,6 CPS pour quelques clics) a été enregistré et l'onglet est revenu à l'accueil ; non reproduit en 3 essais
dans le panneau ni dans Playwright (clic droit répété, touche maintenue, appui tactile). Le comptage a été rendu plus robuste :
`mousedown` pour la souris (émis pour chaque bouton, contrairement à `pointerdown` quand un autre bouton est encore enfoncé),
`pointerdown` + `preventDefault` pour le doigt et le stylet (pas de double comptage avec le clic émulé).

## Tests
28 tests Playwright : départ au premier clic, fin, verrou d'une seconde, relance, record (premier, nouveau, conservé), clic droit,
clic du milieu, Espace, Entrée, touche maintenue, activation sans souris ni clavier (lecteur d'écran), Échap, durée mémorisée,
changement de durée pendant un test, 1 s sans régularité, effacement des records, données stockées invalides, stockage bloqué,
appui tactile, pluriels et nombres français, axe clair/sombre, clavier seul, 320 px. 11 tests unitaires (dont un bug réel trouvé :
un tableau JSON stocké était lu comme des records).

## Relecture de code
- Si le focus quittait la zone pendant qu'une touche était enfoncée, le drapeau anti-double-comptage restait levé et une activation
  par lecteur d'écran aurait été ignorée. Remis à zéro au `blur`. Corrigé.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/cps-test/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 0 ms |
| /fr/test-cps/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 0 ms |

JS de la page : 2,6 Ko compressés. Sitemap et hreflang (en, fr, x-default) vérifiés.
