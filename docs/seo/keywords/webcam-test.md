# Mots-clés — Test de webcam

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- « webcam test » : page 1 de sites outils (webcammictest, webcamtests, webcam-test.github.io, cameratest.app) et quelques marques
  (VEED, ScreenPal). Pas de site indélogeable → **accessible**.
- Attendus : aperçu en direct, **résolution réelle** et **images par seconde mesurées**, verdict d'éclairage, photo, « rien n'est envoyé ».
- FR : « test webcam », « tester sa webcam / sa caméra » ; les concurrents FR reprennent les mêmes fonctions.

## Cluster EN — `/en/webcam-test/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| webcam test | Transactionnelle (outil) | TH | **Principal** |
| camera test / test my camera | Transactionnelle | H | Secondaire |
| online webcam test / test webcam online | Transactionnelle | H | Secondaire |
| webcam resolution test / webcam fps test | Transactionnelle | M | Secondaire (mesures) |
| webcam not working / camera not detected | Informationnelle | H | Section dépannage |
| mirror webcam / webcam mirror | Transactionnelle | B–M | Option miroir |
| take a picture with webcam | Transactionnelle | M | Bouton photo |

## Cluster FR — `/fr/test-webcam/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| test webcam | Transactionnelle | H | **Principal** |
| tester sa webcam / tester sa caméra | Transactionnelle | M–H | Secondaire |
| test caméra en ligne | Transactionnelle | M | Secondaire |
| webcam ne fonctionne pas / caméra non détectée | Informationnelle | M | Dépannage |
| résolution webcam | Informationnelle | B | Mesures + FAQ |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Test de webcam (tête) | 5 | 5 | 3 | **7** |
| Webcam qui ne marche pas | 4 | 4 | 3 | 5 |
| Résolution / FPS | 3 | 5 | 2 | 6 |

## Conséquences pour l'outil et la page
- Bouton « Tester ma webcam », choix de la caméra, aperçu en direct (miroir activable).
- Mesures réelles : résolution livrée, images par seconde mesurées, résolution maximale annoncée par la caméra.
- Verdict d'éclairage (image trop sombre / correcte / surexposée), calculé sur l'image en direct, sans rien envoyer.
- Photo à télécharger en PNG.
- Erreurs précises (autorisation, aucune caméra, caméra occupée), comme le test de micro.
- Slugs confirmés : `webcam-test` / `test-webcam`.
