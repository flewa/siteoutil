# Mots-clés — Sudoku

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- EN : « sudoku » / « free sudoku » / « sudoku online » : requêtes énormes dominées par sudoku.com, websudoku, NYT, Washington Post,
  Arkadium. Très difficile en tête ; la longue traîne (« daily sudoku », « sudoku expert », « sudoku with notes ») est plus accessible.
- FR : « sudoku gratuit », « sudoku en ligne », « sudoku du jour », « sudoku difficile » : sudokufr, livesudoku, jeudusudoku… concurrence
  moyenne, souvent chargée de publicité.
- Attendus : 4 ou 5 niveaux, grille du jour, notes (petits chiffres), annuler, indices, chrono, sauvegarde de la partie, impression.
- **Différenciation** : sans publicité ni compte, grille du jour identique pour tous (calculée dans le navigateur à partir de la date),
  solution unique garantie, jouable entièrement au clavier et avec un lecteur d'écran, explication honnête des niveaux.

## Cluster EN — `/en/sudoku/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| sudoku / sudoku online / free sudoku | Transactionnelle (jeu) | TH | **Principal** |
| daily sudoku | Transactionnelle | H | Grille du jour |
| sudoku easy / medium / hard / expert | Transactionnelle | H | Niveaux |
| how to play sudoku / sudoku rules | Informationnelle | M | Section règles |
| sudoku tips / strategies | Informationnelle | M | Section techniques |

## Cluster FR — `/fr/sudoku/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| sudoku gratuit / sudoku en ligne | Transactionnelle | H | **Principal** |
| sudoku du jour | Transactionnelle | M–H | Grille du jour |
| sudoku facile / difficile / expert | Transactionnelle | M | Niveaux |
| règles du sudoku / comment jouer | Informationnelle | M | Section règles |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Sudoku (tête) | 5 | 5 | 5 | 5 |
| Grille du jour | 4 | 5 | 3 | 6 |
| Niveaux | 4 | 5 | 3 | 6 |
| Règles / techniques | 3 | 4 | 2 | 5 |

## Conséquences pour l'outil et la page
- Niveaux facile, moyen, difficile, expert + grille du jour ; solution unique garantie.
- Notes, annuler, effacer, indice, erreurs signalées (conflits), chrono, partie sauvegardée dans le navigateur.
- Clavier complet (flèches, chiffres, Suppr, N pour les notes, Ctrl+Z) et pavé tactile.
- Contenu : règles en 3 phrases, techniques de base, ce que signifient les niveaux.
- Slugs confirmés : `sudoku` / `sudoku`.
