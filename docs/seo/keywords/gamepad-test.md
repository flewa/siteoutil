# Mots-clés — Test de manette

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- « gamepad tester / controller test » : page 1 de sites outils (gamepadla, controllerlab, joycheck, controllertest, gamepad-tester.net…)
  sur l'API Gamepad du W3C → **accessible**, mais il faut un outil complet.
- La **dérive des joysticks** (stick drift) est l'intention n° 1 : beaucoup de pages dédiées, avec mesure « sticks lâchés »,
  niveau de gravité et **zone morte recommandée**.
- Attendus : boutons, gâchettes analogiques (valeur), joysticks (position), vibration, PS5 / Xbox / Switch / PC.
- FR : « test manette », « test drift manette », « tester sa manette PS5 / Xbox ».

## Cluster EN — `/en/gamepad-test/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| gamepad tester / gamepad test | Transactionnelle (outil) | H | **Principal** |
| controller tester / controller test | Transactionnelle | H | Secondaire |
| stick drift test / joystick drift test | Transactionnelle | H | Secondaire (mesure de dérive) |
| ps5 controller test / dualsense test | Transactionnelle | M | Secondaire (libellés PlayStation) |
| xbox controller test | Transactionnelle | M | Secondaire (libellés Xbox) |
| switch pro controller test | Transactionnelle | B–M | Longue traîne |
| controller deadzone | Informationnelle | B–M | Zone morte recommandée + FAQ |
| how to fix stick drift | Informationnelle | M | Section dépannage |

## Cluster FR — `/fr/test-manette/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| test manette | Transactionnelle | M–H | **Principal** |
| tester sa manette en ligne | Transactionnelle | M | Secondaire |
| test drift manette / drift joystick | Transactionnelle | M | Secondaire |
| test manette ps5 / test manette xbox | Transactionnelle | M | Secondaire |
| réparer drift manette | Informationnelle | M | Dépannage |
| zone morte manette | Informationnelle | B | FAQ |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Test de manette (tête) | 4 | 5 | 3 | 6 |
| Dérive des joysticks | 4 | 5 | 2 | **7** |
| Par marque (PS5, Xbox, Switch) | 3 | 4 | 2 | 5 |

## Conséquences pour l'outil et la page
- Manette dessinée (disposition standard) avec libellés Xbox, PlayStation ou Nintendo selon la manette détectée.
- Boutons qui s'allument et restent marqués une fois testés, gâchettes en valeur (0–100 %), joysticks en position.
- **Mesure de dérive** guidée : lâcher les sticks, 5 s d'enregistrement, niveau (aucune, légère, nette, forte) et zone morte conseillée.
- Vibration quand le navigateur le permet.
- Slugs confirmés : `gamepad-test` / `test-manette`.
