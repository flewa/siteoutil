# Audits — Test de manette (28/11/2026)

Pages : `/en/gamepad-test/`, `/fr/test-manette/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec une manette simulée (API Gamepad remplacée dans la page).

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Note | L'intro de la page et la consigne d'attente se répètent presque mot pour mot. | Gardé : l'intro sert au SEO, la consigne disparaît dès qu'une manette est branchée. |
| 2 | Note | Libellés du dessin à ~9 px sur 375 px. | Gardé : dessin décoratif (`aria-hidden`) ; la liste brute donne la même information en texte. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 4.1.3 | Aucun retour pour les lecteurs d'écran quand un bouton de la manette fonctionne (compteur non live, dessin masqué). | Annonce « A fonctionne. 3 boutons testés sur 17 » à chaque nouveau bouton (test ajouté). |

Vérifié conforme : statut de connexion `role="status"`, compte à rebours de dérive `aria-live`, état « testé » par l'épaisseur du contour
et pas seulement la couleur, boutons inactifs `aria-disabled`. axe : 0 violation (EN/FR, clair/sombre).

## Tests
20 tests Playwright : connexion, boutons, gâchette, joystick, libellés PlayStation, dérive (horloge simulée), vibration, déconnexion,
déconnexion pendant la dérive, manette non standard, navigateur sans API, annonces, axe, 320 px. 11 tests unitaires
(dont un bug réel trouvé : « Xbox Wireless Controller » détectée comme PlayStation).

## Relecture de code
- ~20 `querySelector` par image dans la boucle → éléments du dessin mis en cache. Corrigé.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/gamepad-test/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 0 ms |
| /fr/test-manette/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 0 ms |

JS de la page : 2,7 Ko compressés.
