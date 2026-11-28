# Redimensionner une image pour les réseaux sociaux — comportement

Posture : **transitoire** (une à trois minutes, une image, un ou deux formats). Objectif de l'utilisateur : obtenir un fichier
aux pixels exacts d'un format, avec la partie importante de la photo au bon endroit.

## Récit d'usage
| Moment | Ce que voit l'utilisateur |
| --- | --- |
| Arrivée | Choix du réseau et du format déjà réglés (dernier utilisé, sinon Instagram portrait 4:5), taille de sortie affichée (« 1080 × 1350 px · 4:5 »), zone de dépôt. |
| Image ouverte | **Pic** : la photo apparaît directement au format, cadrée pour remplir le cadre, centrée ; ce qui sera coupé reste visible en grisé autour du cadre ; guides du format (cercle du profil, zones de sécurité). |
| Ajustement | Glisser la photo, zoomer ; en changeant de format, la photo se recadre seule. |
| Fin | « Télécharger 1080 × 1350 JPG » → fichier enregistré, confirmation avec nom et poids. Changer de format et retélécharger reste à un clic. |

## Zéro mode
Pas de bascule « recadrer / ajuster » : le **zoom** va de « image entière visible » (minimum) à 400 % du cadre rempli.
Deux raccourcis : **Remplir le cadre** (100 %) et **Image entière**. Quand l'image ne couvre pas le cadre, le **fond** choisi
(photo floutée par défaut, blanc, noir, couleur) remplit le reste ; le réglage du fond est toujours visible, avec son aide.

## Règles
- Position : sur chaque axe, si l'image dépasse le cadre, elle doit le couvrir (pas de bord vide) ; si elle est plus petite, elle reste
  entière dans le cadre. Le zoom garde fixe le point sous le curseur (molette, pincement) ou le centre du cadre (curseur, clavier).
- Changement de format : recadrage automatique « remplir, centré ». Le réglage fait sur un format est gardé si l'on y revient (même image).
- Nouvelle image : remplace la précédente, réglages de cadrage remis à zéro, format conservé.
- Format personnalisé : largeur et hauteur de 16 à 6000 px, valeurs ramenées dans les bornes à la sortie du champ.
- Export : pixels exacts du format ; JPG (défaut, qualité 92) ou PNG ; métadonnées retirées. Si le réseau a une limite de poids
  (X profil 2 Mo, miniature YouTube 2 Mo, bannière YouTube 6 Mo, LinkedIn 8 Mo / 3 Mo), la qualité JPG est baissée par paliers
  jusqu'à passer sous la limite (minimum 60), et la page le dit ; en PNG trop lourd : avertissement qui propose le JPG.
- Image trop petite : si la zone recadrée contient moins de pixels que la sortie (agrandissement), avertissement écrit
  « Votre image sera agrandie (zone utilisée : 640 × 800 px) : elle risque d'être floue. » — jamais bloquant.
- Réglages mémorisés : réseau + format, taille personnalisée, JPG/PNG, fond.
- Fichier : même lecture que le convertisseur (signature, HEIC via libheif), une seule image à la fois.

## États
| État | Entrée | Sortie |
| --- | --- | --- |
| Vide | chargement de page, échec de lecture | fichier choisi → Ouverture |
| Ouverture | fichier choisi | réussite → Prêt ; échec → Vide + erreur écrite sous la zone de dépôt |
| Prêt | image lue | Exporter, nouveau fichier → Ouverture |
| Export | clic Télécharger (bouton `aria-busy`, désactivé) | fichier enregistré → Prêt + confirmation |

## Saisie
| Action | Souris | Tactile | Clavier / lecteur d'écran |
| --- | --- | --- | --- |
| Déplacer | glisser dans l'aperçu | glisser à un doigt | flèches sur l'aperçu (1 % du cadre, Maj : 10 %) ; curseurs « Position horizontale / verticale » |
| Zoomer | molette sur l'aperçu | pincer | `+` / `-` sur l'aperçu ; curseur « Zoom » |
| Remplir / entière | boutons | boutons | boutons ; `0` sur l'aperçu = remplir |
| Changer d'image | bouton « Autre image », ou déposer un fichier sur l'aperçu | bouton | bouton |

Les curseurs de position sont l'alternative au glisser (WCAG 2.5.7) ; un axe sans marge de déplacement est désactivé.
L'aperçu (focusable) annonce sa fonction et ses raccourcis par `aria-describedby`.

## Retours
- Aperçu redessiné à chaque mouvement (une image par trame, `requestAnimationFrame`).
- Guides selon le format, cochables (« Afficher les repères ») : cercle pour les photos de profil ; bandes du haut et du bas pour les
  formats 9:16 (≈ 250 px et 340 px, approximatif) ; rectangle « visible partout » pour la bannière YouTube (1546 × 423) et la
  couverture Facebook sur téléphone ; conseil écrit pour les formats dont un coin est masqué (X, LinkedIn).
- Taille de la zone utilisée affichée sous l'aperçu (pixels de l'image d'origine), avertissement d'agrandissement.
- Annonces : image ouverte (« photo.jpg ouverte, 4032 × 3024 px »), fichier enregistré, erreurs.

## Mise en page
- Mobile : format (2 listes), aperçu (hauteur ≤ 42 svh), zoom, Télécharger + Autre image, puis position, fond, export. Le bouton
  Télécharger reste visible sans défiler sur 375 × 667 une fois l'image ouverte (défilement automatique de l'outil en haut de l'écran
  à l'ouverture si besoin).
- Bureau : aperçu à gauche, réglages à droite.
