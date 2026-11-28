# Mots-clés — Convertisseur d'images

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes) — volumes en ordres de grandeur.

## Lecture des SERP
- EN : « heic to jpg » est de loin la plus grosse requête du sujet (photos d'iPhone), puis « webp to jpg », « webp to png »,
  « avif to jpg ». La SERP est saturée de petits sites « no upload » (heic.dev, heicly, openmyheic, localjpg…) : l'argument
  « dans le navigateur, sans envoi » est devenu la norme, plus une différence.
- FR : « convertir heic en jpg », « webp en jpg » ; SERP plus faible (pdf-convertisseur, onsubmit, heic.me/fr…).
- Attendus : plusieurs fichiers à la fois, ZIP, choix JPG/PNG, qualité, pas de filigrane ni de limite.
- **Différenciation** possible : une seule page claire pour tous les formats, accessible et rapide, données de localisation (GPS)
  retirées et dit clairement, transparence conservée en PNG, explication honnête des formats, site d'outils complet (liens internes).

## Cluster EN — `/en/image-converter/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| heic to jpg | Transactionnelle | TH | **Principal** (titre, H1, intro) |
| webp to jpg / webp to png | Transactionnelle | H | Secondaire |
| avif to jpg | Transactionnelle | M | Secondaire |
| image converter / convert image to jpg | Transactionnelle | H | Secondaire |
| how to open heic on windows | Informationnelle | M | FAQ |
| what is heic / webp / avif | Informationnelle | M | Section formats |

## Cluster FR — `/fr/convertisseur-image/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| convertir heic en jpg | Transactionnelle | H | **Principal** |
| convertir webp en jpg / png | Transactionnelle | M–H | Secondaire |
| convertisseur image gratuit | Transactionnelle | M | Secondaire |
| ouvrir un fichier heic sur pc | Informationnelle | M | FAQ |

## Priorités
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| HEIC → JPG | 5 | 5 | 4 | 6 |
| WebP / AVIF → JPG, PNG | 4 | 5 | 3 | 6 |
| Formats expliqués | 2 | 4 | 2 | 4 |

## Conséquences pour l'outil et la page
- Entrées : HEIC/HEIF (bibliothèque libheif en WebAssembly, chargée seulement si besoin), WebP, AVIF, PNG, JPG, GIF, BMP.
- Sorties : JPG (qualité réglable, fond blanc pour la transparence) ou PNG (transparence gardée).
- Plusieurs fichiers, téléchargement un par un ou en ZIP, aperçu, taille avant/après, orientation de la photo respectée,
  métadonnées (dont la position GPS) retirées.
- Slugs confirmés : `image-converter` / `convertisseur-image`.
