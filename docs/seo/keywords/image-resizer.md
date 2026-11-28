# Mots-clés — Redimensionner une image pour les réseaux sociaux

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- EN : « social media image resizer » : nombreux petits outils « no upload » (imageonline, bundle.social, socialcropkit,
  imagesizetool…). Les requêtes « [réseau] [format] size » (instagram post size, youtube thumbnail size, linkedin banner size)
  sont énormes mais **informationnelles** : elles amènent des articles-guides, pas des outils → la page doit **répondre** à ces questions
  (tableau des tailles) et proposer l'outil juste au-dessus.
- FR : « redimensionner photo instagram », « taille image réseaux sociaux » : Fotor, Adobe Express, Picsart, quelques petits outils.
- Attendus : choix réseau + format, recadrage déplaçable, zoom, téléchargement à la taille exacte, sans filigrane.
- **Différenciation** : tailles vérifiées et datées (sources), zones de sécurité visibles (stories, bannière YouTube, photo de profil
  ronde), mode « sans recadrer » avec fond, avertissement si l'image est trop petite, recadrage utilisable au clavier, HEIC accepté.

## Cluster EN — `/en/social-media-image-resizer/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| social media image resizer | Transactionnelle | M–H | **Principal** |
| resize image for instagram / instagram post size | Transac. / Info | TH | Secondaire + tableau |
| youtube thumbnail size / youtube banner size | Informationnelle | H | Tableau + FAQ |
| linkedin banner size / x header size | Informationnelle | H | Tableau |
| instagram story size / safe zone | Informationnelle | M | Section zones de sécurité |

## Cluster FR — `/fr/redimensionner-image-reseaux-sociaux/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| redimensionner image réseaux sociaux | Transactionnelle | M | **Principal** |
| redimensionner photo instagram | Transactionnelle | M–H | Secondaire |
| taille image instagram / miniature youtube / bannière linkedin | Informationnelle | H | Tableau |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Outil de redimensionnement | 4 | 5 | 4 | 5 |
| Tailles par réseau (tableau) | 5 | 4 | 4 | 5 |
| Zones de sécurité | 3 | 5 | 2 | 6 |

## Conséquences
- Tableau des tailles dans la page (extrait possible en position zéro), tailles datées.
- Slugs confirmés : `social-media-image-resizer` / `redimensionner-image-reseaux-sociaux`.
- Dimensions : voir `docs/specs/social-image-sizes.md`.
