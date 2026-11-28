# Mots-clés — Roue de tirage au sort

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- EN : « wheel of names » est presque une marque (wheelofnames.com domine) mais la requête reste générique et énorme ; « spin the wheel »,
  « wheel spinner », « random name picker » ramènent les mêmes outils (pickerwheel, spinthewheel, uplup…). SERP très concurrentielle,
  sans géant hors des sites spécialisés → viser la longue traîne (« random name picker », « wheel spinner for classroom », « yes or no wheel »).
- FR : « roue aléatoire » est la tête (tiragesimple, spinandpick, osmova, vmaths…), « tirage au sort » est plus large (concours, listes).
  SERP plus faible qu'en anglais.
- Attendus : coller une liste (un nom par ligne), roue colorée, retirer le gagnant, mélanger, son optionnel, plein écran.
- **Différenciation** : tirage réellement équitable (générateur aléatoire cryptographique, expliqué), rien d'envoyé, utilisable au clavier
  et annoncé aux lecteurs d'écran, historique des tirages.

## Cluster EN — `/en/wheel-spinner/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| spin the wheel / wheel spinner | Transactionnelle (outil) | TH | **Principal** |
| wheel of names | Transactionnelle (quasi-marque) | TH | Secondaire (texte, sans imiter la marque) |
| random name picker | Transactionnelle | H | Secondaire |
| random picker wheel / decision wheel | Transactionnelle | M | Secondaire |
| is a wheel spinner really random | Informationnelle | B | FAQ |

## Cluster FR — `/fr/roue-aleatoire/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| roue aléatoire | Transactionnelle | H | **Principal** |
| tirage au sort en ligne / de noms | Transactionnelle | H | Secondaire |
| roue de la fortune en ligne | Transactionnelle | M | Secondaire |
| roue des prénoms (classe) | Transactionnelle | M | Texte (enseignants) |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Roue (tête) | 5 | 5 | 5 | 5 |
| Tirage de noms / classe | 4 | 5 | 3 | 6 |
| Équité du tirage | 2 | 4 | 1 | 5 |

## Conséquences pour l'outil et la page
- Liste un élément par ligne (exemple prérempli pour pouvoir tourner tout de suite), mélanger, trier, vider.
- Tourner : bouton, clic sur la roue, Espace ou Entrée ; gagnant affiché et annoncé ; option « retirer le gagnant » ; historique.
- Tirage par `crypto.getRandomValues` (sans biais), animation de 4 à 5 s réduite si l'utilisateur limite les animations.
- Liste gardée dans le navigateur, jamais envoyée.
- Slugs : `wheel-spinner` / **`roue-aleatoire`** (au lieu de `roue-tirage-au-sort` : « roue aléatoire » est la tête de la SERP française).
