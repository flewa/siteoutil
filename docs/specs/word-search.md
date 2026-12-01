# Mots mêlés — comportement

Posture : **transitoire à souveraine légère** (5 à 15 minutes, une grille). Deux publics : joueurs en ligne (téléphone, ordinateur)
et personnes qui **impriment** (enseignants, parents, seniors).

## Récit d'usage
| Moment | Ce que voit l'utilisateur |
| --- | --- |
| Arrivée | Une grille est déjà là (dernier thème et niveau, sinon Animaux, Moyen), la liste des mots à côté ou dessous. Rien à configurer pour commencer. |
| Recherche | Glisser du premier à la dernière lettre ; la sélection suit le doigt en ligne droite. |
| Mot trouvé | **Pic** : le mot reste surligné dans sa couleur, il est barré dans la liste, compteur « 5 / 12 ». |
| Fin | Tous les mots trouvés : « Bravo ! 12 mots en 4 min 12 s », bouton **Nouvelle grille** (même thème et niveau). |
| Impression | **Imprimer** : la grille et la liste seules sur une page A4, avec le corrigé sur une seconde page si coché, en gros caractères si coché. |

## Réglages (au-dessus de la grille)
- **Thème** (liste) : 12 thèmes, listes de mots écrites dans chaque langue.
- **Niveau** (liste) : Facile 10 × 10, 8 mots, horizontal et vertical seulement ; Moyen 12 × 12, 12 mots, + diagonales ;
  Difficile 13 × 13, 16 mots, 8 directions (à l'envers compris).
- Changer de thème ou de niveau lance une nouvelle grille (la partie en cours n'est pas encore « gagnée » : pas de confirmation,
  le geste est volontaire et une grille se refait en un clic).

## Règles de la grille
- Lettres en majuscules sans accents ni espaces ni tirets (« éléphant » → ELEPHANT), liste affichée avec l'orthographe normale.
- Chaque mot apparaît **une seule fois** dans la grille (y compris à l'envers, palindromes exclus des listes), cases vides remplies
  de lettres tirées selon la fréquence des lettres de la langue.
- Mots placés du plus long au plus court, croisements autorisés sur une lettre identique.

## Sélection (3 façons, aucun mode à activer)
| Façon | Geste |
| --- | --- |
| Glisser (souris, doigt) | Appui sur la 1re lettre, glisser, relâcher sur la dernière. La sélection se cale sur la direction la plus proche des 8. |
| Deux touchers (alternative au glisser, WCAG 2.5.7) | Toucher la 1re lettre (elle reste marquée), puis la dernière. Toucher de nouveau la 1re ou Échap annule. |
| Clavier | Flèches pour se déplacer dans la grille, Entrée ou Espace sur la 1re lettre puis sur la dernière ; Échap annule. |

Sélection correcte (dans un sens ou dans l'autre) → mot trouvé. Sinon la sélection s'efface, sans pénalité, avec une annonce discrète.

## Retours
- Surlignage en direct pendant la sélection ; mots trouvés en bandes de couleur (6 couleurs en alternance, contraste du texte ≥ 4,5:1).
- Liste : mot barré **et** coche (pas seulement la couleur). Compteur et chrono (en pause quand l'onglet est caché).
- Annonces : « Trouvé : LION. 5 sur 12. », « Pas de mot ici. », fin de partie.

## Mémoire
Partie en cours (thème, niveau, graine, mots trouvés, temps) gardée dans le navigateur : on la retrouve en revenant.

## Impression
CSS d'impression : seuls titre, grille, liste des mots (et corrigé en page 2) sont imprimés, sans couleurs de fond ; gros caractères
= cases plus grandes et police plus grosse (même grille). Aucune autre partie de la page n'est imprimée.

## Mise en page
- Téléphone : réglages (2 listes), grille pleine largeur (cases ≥ 24 px à 13 × 13 sur 320 px de contenu), boutons, liste des mots.
- Bureau : grille à gauche, liste des mots et boutons à droite.
