# Mots-clés — Test de clavier

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- « keyboard test / keyboard tester » : page 1 remplie de petits sites outils récents (keyboardtester.uk, key-test.com,
  keyboardtester.click, mygamepadtester…). Pas de géant indélogeable → **accessible** avec un outil meilleur et une page complète.
- Les concurrents mettent en avant : chaque touche s'allume, touches testées marquées, ghosting / NKRO, chatter (double frappe).
  Chatter = surtout des pages dédiées (« keyboard chatter test », seuil ~60–80 ms entre deux appuis).
- FR : « test clavier », « testeur clavier AZERTY » ; les concurrents insistent sur la disposition AZERTY et la détection
  de la touche physique (indépendante de la disposition).

## Cluster EN — `/en/keyboard-test/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| keyboard test | Transactionnelle (outil) | TH | **Principal** |
| keyboard tester | Transactionnelle | H | Secondaire |
| test keyboard online / online keyboard test | Transactionnelle | H | Secondaire |
| key tester / keyboard checker | Transactionnelle | M | Secondaire |
| keyboard ghosting test / anti-ghosting test | Transactionnelle | M | Secondaire (compteur de touches simultanées) |
| n-key rollover test / nkro test | Transactionnelle | B–M | Secondaire |
| keyboard chatter test / double typing test | Transactionnelle | M | Secondaire (détection de double frappe) |
| laptop keyboard test | Transactionnelle | M | Longue traîne (texte) |
| why is my keyboard key not working | Informationnelle | M | FAQ / section dépannage |
| does the Fn key show up in a keyboard test | Informationnelle | B | FAQ |

## Cluster FR — `/fr/test-clavier/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| test clavier | Transactionnelle | H | **Principal** |
| tester son clavier en ligne / test clavier en ligne | Transactionnelle | M–H | Secondaire |
| testeur clavier / test touches clavier | Transactionnelle | M | Secondaire |
| test clavier azerty | Transactionnelle | M | Secondaire (disposition AZERTY par défaut) |
| test clavier ghosting / anti-ghosting | Transactionnelle | B | Secondaire |
| touche clavier qui ne marche plus | Informationnelle | M | Section dépannage |
| clavier qui tape deux fois | Informationnelle | B–M | Section double frappe |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Test de clavier (tête) | 5 | 5 | 3 | **7** |
| Ghosting / NKRO | 3 | 5 | 2 | 6 |
| Chatter / double frappe | 3 | 5 | 2 | 6 |
| Dépannage « touche qui ne marche pas » | 3 | 4 | 3 | 4 |

## Conséquences pour l'outil et la page
- Clavier visuel complet (avec pavé numérique masquable), dispositions US, UK, AZERTY, QWERTZ, détectée automatiquement quand le navigateur le permet.
- Détection par **touche physique** (`event.code`) : fonctionne quelle que soit la disposition.
- Compteurs : touches testées / total, maximum de touches enfoncées en même temps (ghosting), doubles frappes suspectes (< 60 ms).
- Détail de la dernière touche (nom, code, côté gauche/droite).
- Texte : mode d'emploi, ghosting, double frappe, dépannage d'une touche muette, touches qu'un navigateur ne peut pas voir (Fn, Impr. écran…).
- Slugs confirmés : `keyboard-test` / `test-clavier`.
