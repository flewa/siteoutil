# Audits — Test de micro (28/11/2026)

Pages : `/en/mic-test/`, `/fr/test-micro/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec micro simulé par Edge (`--use-fake-device-for-media-stream`).

## Ergonomie et accessibilité
| # | Critère / gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 4.1.3 | Messages d'erreur lus deux fois (zone `role=status` + annonceur global). | Une seule annonce, par la zone de statut. |
| 2 | 2.4.3 | Le bouton Démarrer disparaît quand le test démarre : le focus clavier tombait sur la page. Idem pour Arrêter quand le micro est débranché. | Le focus suit le bouton visible (Arrêter ↔ Démarrer/Réessayer). |
| 3 | 2.5.8 | Case « Réduction de bruit » écrasée à 21 × 24 px sur 320 px. | Règle globale : une case à cocher ne rétrécit pas. |

Vérifié conforme : `role=meter` + `aria-valuetext` (« −23 dB, bon niveau », 2 mises à jour/s), onde décorative masquée,
verdict en texte (les zones de couleur de la barre ne portent pas seules l'information). axe : 0 violation (EN/FR, clair/sombre, en écoute).

## Relecture de code
- **Course** : deux démarrages qui se chevauchent laissaient un flux micro ouvert (voyant allumé). Corrigé (numéro de démarrage),
  test de non-régression ajouté.
- Bouton Démarrer inactif pendant la demande d'autorisation.
- Couleur de l'onde lue une fois par démarrage au lieu de 60 fois par seconde.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/mic-test/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 70 ms |
| /fr/test-micro/ | 100 | 100 | 100 | 100 | 1,4 s | 0 | 70 ms |

JS de la page : 3,1 Ko compressés. JSON-LD : `permissions: microphone` ; en-tête `Permissions-Policy: microphone=(self)`.
