# Audits — Roue aléatoire (28/11/2026)

Pages : `/en/wheel-spinner/`, `/fr/roue-aleatoire/` (slug français changé : « roue aléatoire » est la tête de la SERP).
Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec tirage aléatoire contrôlé (`crypto.getRandomValues` remplacé) et horloge figée.

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur 375 × 667, le résultat s'affichait sous la ligne de flottaison : il fallait défiler pour savoir qui avait gagné. | Le résultat est aussi posé au centre de la roue (`aria-hidden`, le bloc Résultat reste la version lue). |
| 2 | Note | Le mode d'emploi disait « history » alors que l'interface dit « Previous results ». | Texte aligné sur le libellé, EN et FR. |
| 3 | Note | La liste est partagée entre /en/ et /fr/ (même navigateur) : un visiteur qui a utilisé la page française retrouve ses prénoms en anglais. | Gardé : c'est la liste de l'utilisateur, pas un texte d'exemple. |
| 4 | Note | Les libellés de la moitié gauche sont à l'envers à l'arrêt. | Gardé : texte radial habituel des roues, la position change à chaque tirage. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 2.5.8 | Case « retirer le résultat » de 20 × 20 px. | 24 × 24 px. |
| 2 | 4.1.2 / bonne pratique | Le bouton principal référençait la consigne « au moins 2 éléments » même masquée : une description masquée est quand même lue. | `aria-describedby` posé seulement quand la consigne s'affiche (testé avec `toHaveAccessibleDescription`). |

Vérifié conforme : roue `role="img"` avec un libellé qui suit le nombre d'éléments (« Wheel with 6 entries », « Empty wheel ») ;
résultat annoncé et affiché en texte ; liste en lecture seule et boutons `aria-disabled` pendant la rotation ; focus ramené sur le bouton
principal après « Retirer » et « Effacer les résultats », sur la liste après « Annuler » ; animation de 4,5 s (moins de 5 s, 2.2.2) et
résultat immédiat avec `prefers-reduced-motion` ; texte des parts ≥ 4,5:1 sur chaque couleur (test unitaire), deux parts voisines jamais
de la même couleur. axe : 0 violation (EN clair, FR sombre, avant et après un tirage).

## Tests
22 tests Playwright : rotation animée et verrouillage, élément sous le pointeur = résultat (calculé depuis la rotation affichée),
mouvement réduit, clic sur la roue, retrait manuel et automatique (option mémorisée), liste vide / 1 élément / doublons, vider puis annuler,
tri et mélange, liste gardée, 600 lignes plafonnées à 500, nom très long, historique effacé, stockage bloqué, français, axe, 320 px.
15 tests unitaires : tirage sans biais (rejet), uniformité sur 50 000 tirages, géométrie (arrêt sur la part tirée, toujours en avant),
mélange, tri naturel et accentué, libellés coupés sans casser un emoji, couleurs voisines et contrastes.

## Relecture de code
- Le résultat était recalculé depuis l'angle final ; c'est maintenant directement l'élément tiré (la géométrie est couverte par les tests).
- La roue était dessinée deux fois au chargement (initialisation + premier appel du ResizeObserver) : redessin seulement si la taille change.
- La taille du canvas était mesurée avec `getBoundingClientRect`, qui grossit quand la roue s'arrête en biais : remplacé par `clientWidth`.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/wheel-spinner/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 60 ms |
| /fr/roue-aleatoire/ | 99 | 100 | 100 | 100 | 1,5 s | 0 | 100 ms |

TBT dû au premier dessin du canvas (texte des parts) ; reste sous le seuil « bon » de 200 ms. JS de la page : 3 Ko compressés.
Sitemap et hreflang vérifiés, aucune référence à l'ancien slug `roue-tirage-au-sort`.
