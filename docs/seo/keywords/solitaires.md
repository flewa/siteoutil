# Mots-clés — FreeCell et Spider solitaire

> 02/12/2026 : seul FreeCell est construit (à la demande de l'utilisateur) ; le Spider reste à faire, sur la même table de jeu (`src/lib/cards/`).

Date : 01/12/2026. Méthode : inspection des SERP.

## Lecture des SERP
- FreeCell FR : jeuxdesolitaire.fr, solitairebliss, solitairex.io, lycos.fr (32 000 donnes numérotées, annulation illimitée),
  freecell.fr, jeu-de-solitaire.fr (donnes numérotées à rejouer), jeusolitaire.be. Attendu fort : **numéro de donne** compatible
  avec le FreeCell historique de Windows.
- Spider FR : jeu-de-solitaire.fr, solitaire100, jeuxsolitaire.fr, jeusolitaire.be, spidersolitaire-fr (12 variantes),
  osmova. Attendu : **1, 2 ou 4 couleurs**, annulation illimitée.
- EN : « freecell », « free freecell solitaire », « spider solitaire 2 suits » : marché dominé par de gros sites (solitaired,
  247solitaire, worldofsolitaire) : la longue traîne (numéro de donne, couleurs) et le français sont plus accessibles.
- **Différenciation** : donnes FreeCell **identiques à Windows** (même numéro, mêmes cartes) ; jeu complet **au clavier et au
  lecteur d'écran** (piles nommées, cartes énoncées), toucher-toucher en plus du glisser, rien à installer, partie gardée.

## FreeCell — `/en/freecell/`, `/fr/freecell/`
| Mot-clé | Intention | Rôle |
| --- | --- | --- |
| freecell / freecell gratuit | Transac. | **Principal** |
| freecell game number / donne n° | Transac. | Champ numéro + FAQ |
| freecell rules / règles du freecell | Info | FAQ |

## Spider — `/en/spider-solitaire/`, `/fr/spider-solitaire/`
| Mot-clé | Intention | Rôle |
| --- | --- | --- |
| spider solitaire / spider solitaire gratuit | Transac. | **Principal** |
| spider solitaire 1 suit / 2 suits / 4 couleurs | Transac. | Choix des couleurs |
| règles du spider | Info | FAQ |
