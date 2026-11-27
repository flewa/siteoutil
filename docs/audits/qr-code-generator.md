# Audits — Générateur de QR code (28/11/2026)

Pages : `/en/qr-code-generator/`, `/fr/generateur-qr-code/`. Viewports : 320 × 640, 375 × 667, 375 × 812, 1280 × 800. Thèmes clair et sombre.

## Ergonomie (ux-ui-audit)
Méthode : captures d'écran, texte et arbre d'accessibilité de la page, mesures Playwright.
Les sondes JavaScript du skill n'ont pas pu être exécutées dans la page (refusées par le contrôle de sécurité de la session) :
leurs mesures (contraste, cibles, débordement, focus) sont reprises par les tests Playwright + axe.

| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur 375 × 667, « Download PNG » hors du premier écran (test `toBeInViewport` en échec). | Mobile : aperçu 9 rem et boutons côte à côte. |
| 2 | Majeur | Exemple du champ `https://` contredisant l'aide « We add https:// if it's missing ». | Exemple `example.com` / `exemple.fr`. |
| 3 | Majeur | « Colors, logo and size » sans indicateur d'ouverture (marqueur natif supprimé par `display: inline-flex`). | Chevron qui pivote. |
| 4 | Majeur | 6e onglet « Contact » coupé à 375 px. | Onglets en 3 × 2 sur mobile. |
| 5 | Note | « White border » sans unité. | « En carrés du code… ». |
| 6 | Note | Exemple e-mail en anglais sur la page FR. | `nom@exemple.fr`. |
| 7 | Note | Les 3 outils proches sont « Bientôt » (pas de lien). | Se résout avec les outils suivants. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 1.1.1 / 4.1.2 | Aperçu `role="img"` sans nom quand il est vide. | `role` ajouté seulement avec un code. |
| 2 | 4.1.3 | Erreurs de champ non annoncées à leur apparition. | `aria-live="polite"` ; logo : `role="alert"`. |
| 3 | 4.1.3 | Message « trop long » réécrit à chaque frappe (relu en boucle). | Mise à jour seulement si le texte change. |
| 4 | 2.4.3 | Bouton PNG `disabled` pendant la génération : le focus clavier était perdu. | `aria-disabled` + `aria-busy`. |
| 5 | 2.5.3 | Sélecteur de langue : nom accessible « English » sans le texte visible « EN ». | Nom « EN – English ». |
| 6 | 2.5.8 | Lien « Home » du fil d'Ariane à 22 px de haut. | `min-height: 24px`. |

Résultat après corrections : axe 0 violation (EN/FR, clair/sombre, accueil compris), Lighthouse accessibilité 100.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | LCP | CLS | TBT |
| --- | --- | --- | --- | --- |
| /en/qr-code-generator/ | 100 | 1,4 s | 0 | 20 ms |
| /fr/generateur-qr-code/ | 100 | 1,4 s | 0 | 0 ms |
| /en/ | 100 | 1,2 s | 0 | 60 ms |

Poids compressés de la page outil : HTML 9 Ko, CSS 4 Ko, JS 8 Ko, police 41 Ko (mise en cache 1 an).
