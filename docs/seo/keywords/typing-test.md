# Mots-clés — Test de vitesse de frappe

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- EN : « typing test / typing speed test » très concurrentiel (monkeytype, 10fastfingers, typing.com, typingtest.com…) mais SERP faite
  d'outils et d'articles « average typing speed » (≈ 40 WPM pour un adulte, ≈ 50 chez les gens qui passent des tests en ligne,
  60 à 75 WPM = bon niveau). Viser la longue traîne et les autres langues.
- FR : « test de vitesse de frappe » (typingtest.fr, tapevite, keypace, travail-industrie…) : concurrence moyenne, attentes claires :
  mots par minute (MPM), précision, AZERTY, durées 15/30/60/120 s, **avec ou sans accents**.
- **Différenciation** : plusieurs langues (anglais, français, allemand, espagnol) avec leurs accents, n'importe quelle disposition
  (AZERTY, QWERTY, QWERTZ : la page lit les caractères, pas les touches), option « accents facultatifs », sans compte, rien d'envoyé,
  précision honnête (les fautes corrigées comptent), liste des mots ratés.

## Cluster EN — `/en/typing-test/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| typing test / typing speed test | Transactionnelle (outil) | TH | **Principal** |
| wpm test / words per minute test | Transactionnelle | H | Secondaire |
| 1 minute typing test | Transactionnelle | M | Durées |
| average typing speed / good wpm | Informationnelle | H | Section + FAQ |
| french / german / spanish typing test | Transactionnelle | M | Choix de langue |

## Cluster FR — `/fr/test-vitesse-frappe/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| test de vitesse de frappe | Transactionnelle | H | **Principal** |
| test de dactylographie / test de frappe clavier | Transactionnelle | M | Secondaire |
| mots par minute / MPM | Informationnelle | M | Résultat + FAQ |
| vitesse de frappe moyenne | Informationnelle | M | Section |
| test de frappe AZERTY | Transactionnelle | B–M | Texte |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Test de frappe (tête) | 5 | 5 | 5 | 5 |
| Vitesse moyenne / bon score | 4 | 5 | 3 | 6 |
| Test par langue | 3 | 5 | 2 | 6 |

## Conséquences pour l'outil et la page
- Langues : anglais, français, allemand, espagnol (mots courants écrits à la main, accents et majuscules allemandes respectés) ;
  langue de la page par défaut.
- Durées 15, 30, 60 (défaut), 120 s ; chrono au premier caractère.
- Saisie dans un vrai champ (touches mortes et accents fonctionnent comme partout), Espace valide le mot.
- Résultat : MPM nets (5 caractères = 1 mot), MPM bruts, précision (fautes corrigées comprises), mots justes/faux, mots ratés, record.
- Option « accents facultatifs » pour un clavier qui n'a pas les accents de la langue choisie.
- Slugs confirmés : `typing-test` / `test-vitesse-frappe`.
