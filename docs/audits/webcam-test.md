# Audits — Test de webcam (28/11/2026)

Pages : `/en/webcam-test/`, `/fr/test-webcam/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec caméra simulée par Edge (mire).

## Ergonomie
Aucun défaut bloquant : le cadre vidéo porte son bouton de départ (pas d'écran vide), visible sans défiler sur mobile ;
mesures en texte ; vocabulaire identique EN/FR (Frame rate / Fluidité).

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 1.4.11 | En thème clair, anneau de focus `#2a47d4` sur le cadre vidéo `#12151c` : ≈ 2,9:1 (< 3:1). | Jeton `--color-focus-on-media` (`#8fa3ff`, ≈ 7,6:1) sur fond vidéo ; test de non-régression. |

Vérifié conforme : vidéo nommée, une seule annonce par message, focus qui suit les boutons (Démarrer → Prendre une photo → Démarrer/Réessayer),
case miroir 24 px. axe : 0 violation (EN/FR, clair/sombre, en direct).

## Relecture de code
- Préférence de qualité inconnue → liste vide et contrainte de hauteur 0. Corrigé + test.
- Logique d'erreurs getUserMedia mise en commun avec le micro (`src/lib/client/media.ts`).
- Jeton de référence utilisé dans un composant → remplacé par `--color-media-bg` / `--color-on-media`.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/webcam-test/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms |
| /fr/test-webcam/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms |

JS de la page : 2,7 Ko compressés. JSON-LD : `permissions: camera`.
