# Audits — Générateur de police stylée (01/12/2026)

Pages : `/en/fancy-text-generator/`, `/fr/generateur-police-stylee/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.

## Choix
- 23 styles qui s'affichent largement (pas la course aux 300 styles des concurrents) : alphabets mathématiques (gras, italique,
  calligraphié, gothique, ajouré, sans empattement, machine à écrire) avec leurs « trous » remplis par les symboles de type lettre
  (ℎ, ℬ, ℭ, ℝ…), petites capitales, bulles, carrés, pleine largeur, exposant, à l'envers, barré, souligné.
- Tous les caractères sont calculés depuis leurs points de code (aucun échappement dans le code source).
- **Accents gardés** : la lettre de base est stylée et l'accent posé dessus en marque combinante (argument fort en français, où
  beaucoup d'outils perdent les accents).
- Style partiel signalé (« Certains caractères restent normaux ») quand une lettre ou un chiffre n'existe pas dans le style,
  grec et cyrillique compris.
- Aide visible sous le champ : les lecteurs d'écran lisent mal ces caractères. FAQ honnête sur l'accessibilité, le référencement,
  les hashtags et le poids double sur X.
- Copie en un geste (API presse-papiers, repli `execCommand`), bouton « Copié » 2 s + annonce.

## Défauts trouvés et corrigés
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur capture (Edge, Windows), l'accent d'une **majuscule** en gras (« É ») était à peine visible : la marque combinante est dessinée par une autre police. Le texte copié est correct, le rendu dépend de l'appareil. | Promesse nuancée dans les deux pages (« accents gardés dans le texte copié ; sur certains appareils l'accent d'une majuscule peut être mal placé »). |
| 2 | Mineur | Le texte grec ou cyrillique n'était pas signalé comme « partiel ». | Couverture calculée sur toutes les lettres Unicode. Test unitaire. |
| 3 | Mineur | À l'envers, les majuscules symétriques (H, O, S…) devenaient des minuscules retournées. | Table complétée. |

## Accessibilité (WCAG 2.2 AA)
Vérifié conforme : champ avec libellé et aide liée ; chaque bouton Copier a un nom qui commence par son texte visible
(« Copy script text », « Copier le texte gras », 2.5.3) ; annonce « Texte gras copié. » ; liste de styles sous un titre caché ;
exemple affiché en couleur atténuée tant que le champ est vide (contraste vérifié par axe) ; cibles ≥ 24 px ; 320 px sans
défilement horizontal. axe : 0 violation en clair et en sombre. Note : pendant 2 s, le bouton affiche « Copié » alors que son nom
reste « Copier… » ; l'annonce compense.

## Tests
8 tests unitaires (points de code des alphabets, trous, accents, partiel, à l'envers, barré / souligné, tous les styles,
petites capitales, pleine largeur). 5 scénarios Playwright × 2 appareils : exemple puis texte, points de code du gras, copie
vérifiée dans le presse-papiers + annonce, accents et style partiel en français, texte gardé, axe + 320 px.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/fancy-text-generator/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 30 ms | 66 Ko |
| /fr/generateur-police-stylee/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 10 ms | 67 Ko |

JS de l'outil : 2,5 Ko compressés. Sitemap, hreflang, JSON-LD (WebApplication, FAQPage) vérifiés.
