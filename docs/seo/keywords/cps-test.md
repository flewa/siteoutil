# Mots-clés — Test de clics par seconde (CPS)

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- « cps test / click speed test » : SERP très concurrentielle mais faite de sites outils (cpstest.io, clickspeedtest.io, checkcps…),
  sans géant → **accessible avec une page soignée**.
- Durées attendues : 1, 5, 10, 30, 60 s ; le 5 s est la référence. Premier clic = départ (pas de compte à rebours).
- Les concurrents classent avec des surnoms (« Noob », « PvP God ») : peu utile. **Différenciation** : comparer aux plages habituelles
  par durée (≈ 4,5 à 6,5 CPS en 5 s) et montrer la **régularité seconde par seconde**.
- Public : joueurs (Minecraft PvP surtout), techniques jitter / butterfly clicking.

## Cluster EN — `/en/cps-test/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| cps test | Transactionnelle (outil) | TH | **Principal** |
| click speed test / clicks per second test | Transactionnelle | H | Secondaire |
| 5 second cps test, 10 second cps test… | Transactionnelle | M | Secondaire (sélecteur de durée) |
| cps test minecraft | Transactionnelle | M | Texte |
| what is a good cps / average cps | Informationnelle | M | FAQ + plages par durée |
| jitter clicking / butterfly clicking | Informationnelle | M | Section techniques |
| right click cps test / spacebar cps test | Transactionnelle | B–M | Clic droit et clavier comptés |

## Cluster FR — `/fr/test-cps/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| test cps | Transactionnelle | H | **Principal** |
| clic par seconde / test de clic | Transactionnelle | M–H | Secondaire |
| test cps 5 secondes / 10 secondes | Transactionnelle | M | Sélecteur de durée |
| cps moyen / bon cps | Informationnelle | B–M | FAQ |
| jitter click / butterfly click | Informationnelle | B | Section techniques |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Test CPS (tête) | 5 | 5 | 4 | 6 |
| Durées (5 s, 10 s…) | 4 | 5 | 3 | 6 |
| « Bon CPS » / moyenne | 3 | 5 | 2 | 6 |

## Conséquences pour l'outil et la page
- Durées 1, 5, 10, 30, 60 s ; départ au premier clic ; compteur et chrono en direct.
- Tous les clics comptent : gauche, droit, doigt, Espace ou Entrée (sans la répétition automatique).
- Résultat : CPS, nombre de clics, comparaison honnête à la plage habituelle de la durée, clics par seconde (régularité), record personnel.
- Slugs confirmés : `cps-test` / `test-cps`.
