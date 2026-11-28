# Mots-clés — Test de pixels morts

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- « dead pixel test » : petits sites outils (deadpixeltest.org, deadpixel.tools, stuckpixelfix…) → **accessible**.
- Deux intentions sur la même SERP : **tester** (couleurs unies en plein écran) et **réparer** un pixel bloqué
  (carré qui clignote rapidement, 10 à 30 min). Les meilleurs font les deux et préviennent qu'un pixel *mort* ne se répare pas.
- FR : « test pixel mort », « pixel bloqué », conseils récurrents : nettoyer l'écran d'abord (une poussière ressemble à un pixel mort).
- Sécurité : un carré qui clignote doit rester petit (seuil de flash WCAG 2.3.1) et être précédé d'un avertissement
  pour les personnes photosensibles. Peu de concurrents le font : différenciation honnête.

## Cluster EN — `/en/dead-pixel-test/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| dead pixel test | Transactionnelle (outil) | H | **Principal** |
| dead pixel checker / screen test | Transactionnelle | M–H | Secondaire |
| stuck pixel fixer / fix stuck pixel | Transactionnelle | M–H | Secondaire (réparateur) |
| monitor test / screen color test | Transactionnelle | M | Secondaire |
| backlight bleed test | Transactionnelle | M | Longue traîne (fond noir) |
| dead vs stuck pixel | Informationnelle | B–M | Section + FAQ |
| new monitor dead pixel warranty | Informationnelle | B | FAQ |

## Cluster FR — `/fr/test-pixels-morts/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| test pixel mort | Transactionnelle | M–H | **Principal** |
| test écran pixel / test écran en ligne | Transactionnelle | M | Secondaire |
| pixel bloqué / réparer pixel bloqué | Transactionnelle | M | Secondaire (réparateur) |
| fuite de lumière écran / backlight bleeding | Informationnelle | B | Longue traîne |
| pixel mort garantie | Informationnelle | B | FAQ |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Test de pixels morts | 4 | 5 | 2 | **7** |
| Réparer un pixel bloqué | 4 | 4 | 2 | 6 |
| Fuite de lumière | 2 | 4 | 2 | 4 |

## Conséquences pour l'outil et la page
- Couleurs unies en plein écran (noir, blanc, rouge, vert, bleu, cyan, magenta, jaune, gris), au clic, à l'écran tactile ou aux flèches.
- Réparateur de pixel bloqué : petit carré qui change de couleur à chaque image, déplaçable à la souris, au doigt ou aux flèches,
  avec avertissement épilepsie et taille sous le seuil de flash.
- Slugs confirmés : `dead-pixel-test` / `test-pixels-morts`.
