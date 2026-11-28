# Mots-clés — Test de micro

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- « mic test / microphone test » : page 1 occupée par des sites outils (restream.io, webcammictest, online-mic-test, mictest.io…).
  Restream a de l'autorité ; le reste, ce sont de petits sites → **accessible** avec un outil complet.
- Attendu partout : bouton Démarrer + autorisation, barre de niveau et forme d'onde, enregistrement et réécoute, « rien n'est envoyé ».
  Les meilleurs disent si le niveau est « trop faible / bon / sature ».
- Requête informationnelle très présente : « why is my microphone not working (in the browser) » → la cause n° 1 est la permission
  bloquée (navigateur puis système). Section dépannage précise = valeur ajoutée et longue traîne.

## Cluster EN — `/en/mic-test/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| mic test | Transactionnelle (outil) | TH | **Principal** |
| microphone test / test microphone | Transactionnelle | H | Secondaire |
| test my mic / online mic test | Transactionnelle | H | Secondaire |
| mic checker / mic check | Transactionnelle | M | Secondaire |
| headset mic test / headphone mic test | Transactionnelle | M | Longue traîne (texte) |
| microphone not working / mic not detected | Informationnelle | H | Section dépannage |
| how to allow microphone access in chrome | Informationnelle | M | Section dépannage |
| mic too quiet / mic clipping | Informationnelle | B | Verdict de niveau + FAQ |

## Cluster FR — `/fr/test-micro/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| test micro | Transactionnelle | H | **Principal** |
| tester son micro / test micro en ligne | Transactionnelle | M–H | Secondaire |
| test microphone | Transactionnelle | M | Secondaire |
| test micro casque | Transactionnelle | M | Longue traîne |
| micro ne fonctionne pas / micro non détecté | Informationnelle | M | Section dépannage |
| autoriser le micro chrome | Informationnelle | B–M | Dépannage |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Test de micro (tête) | 5 | 5 | 3 | **7** |
| Micro qui ne marche pas | 4 | 4 | 3 | 5 |
| Micro casque | 3 | 4 | 2 | 5 |

## Conséquences pour l'outil et la page
- Bouton « Tester mon micro » (l'autorisation n'est demandée qu'au clic), choix du micro, barre de niveau + forme d'onde.
- **Verdict lisible** : aucun son / trop faible / bon / sature.
- Enregistrer 5 secondes puis réécouter (reste en mémoire, rien n'est envoyé).
- Infos du micro (nom, fréquence d'échantillonnage) ; option réduction de bruit.
- Messages d'erreur précis : autorisation refusée (navigateur ou système), aucun micro, micro déjà utilisé par une autre appli.
- Slugs confirmés : `mic-test` / `test-micro`.
