# Audits — Test de vitesse de frappe (28/11/2026)

Pages : `/en/typing-test/`, `/fr/test-vitesse-frappe/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures, texte de la page, Playwright + axe avec tirage de mots fixé (`Math.random` remplacé) et horloge figée.

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Sur 375 × 667, les réglages (langue, durée, accents) poussaient le champ de saisie sous la ligne de flottaison. | Compteurs, texte et champ en premier ; réglages (pré-remplis) sous le test. Mode d'emploi ajusté. |
| 2 | Majeur | « 1 mots par minute » / « 1 words per minute ». | Pluriel par `Intl.PluralRules` (titre et annonce). |
| 3 | Majeur | « ss compte pour ß » (accents facultatifs) ne marchait qu'au niveau du mot, pas lettre par lettre ni dans la précision. | Avec les accents facultatifs, les mots allemands contenant ß sont écartés du tirage ; FAQ corrigée. |
| 4 | Note | Les MPM en direct étaient absurdes les premières secondes (2 lettres en 0,3 s). | Au moins 3 s au dénominateur pour l'affichage en direct ; le résultat final utilise la vraie durée. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 3.1.2 | Sur la page française, un texte anglais, allemand ou espagnol était lu avec la voix française. | `lang` posé sur le texte à taper et sur les mots de « Mots à revoir ». |
| 2 | Bonne pratique (Lighthouse) | Le collage était bloqué, ce qui gêne certains outils d'assistance. | Collage permis ; le test n'est alors pas enregistré comme record, et c'est annoncé (`role="status"`). |
| 3 | 2.1.1 | À la fin, le focus passe sur « New text » mais Échap n'y relançait pas le test. | Échap actif sur le champ et sur le bouton. |

Vérifié conforme : champ libellé (libellé visuellement masqué + placeholder identique), texte à taper dans un groupe libellé et lisible ;
lettres justes en vert, fausses en rouge **et** soulignées en vagues, mot en cours souligné (pas la couleur seule) ; compteurs en direct non
annoncés, résultat annoncé ; touches mortes : rien n'est compté pendant la composition ; limite de temps essentielle à l'activité
(exception de 2.2.1), durée au choix jusqu'à 120 s ; cible des cases et radios ≥ 24 px. axe : 0 violation (EN clair, FR sombre ; avant,
pendant et après le test).

## Tests
26 tests Playwright : série complète, chrono au 1er caractère, couleurs des lettres, lettres en trop, retour arrière et précision, espaces,
plusieurs mots insérés d'un coup (clavier mobile), touche morte, défilement du texte, collage, Échap, accents composés/décomposés et
facultatifs (sur « été »), réglages mémorisés, record conservé, français, `lang`, axe, 320 px. 14 tests unitaires (dont les listes de mots :
au moins 150 mots distincts par langue, lettres seulement, pas de « œ » introuvable sur un clavier AZERTY).
Un test des accents passait sans rien vérifier (branche conditionnelle jamais prise) : réécrit pour viser un mot connu.

## Relecture de code
- Échap inactif sur le bouton qui reçoit le focus en fin de test : corrigé (voir accessibilité 3).

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT |
| --- | --- | --- | --- | --- | --- | --- | --- |
| /en/typing-test/ | 99 | 100 | 100 | 100 | 1,5 s | 0 | 90 ms |
| /fr/test-vitesse-frappe/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms |

JS de la page : 6,4 Ko compressés (dont les listes de mots des 4 langues). Sitemap et hreflang vérifiés.
