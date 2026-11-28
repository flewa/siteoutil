# Tailles d'image des réseaux sociaux — vérifiées le 28/11/2026

Source de vérité de `src/tools/image-resizer/presets.ts`. **À revérifier chaque trimestre** (prochaine fois : février 2027) :
les réseaux changent leurs formats sans prévenir (ex. Instagram a ajouté le 3:4 en 2025, LinkedIn est passé de 1128 × 191 à 1512 × 256
pour la couverture des pages entreprise).

Le skill `social-media-skills:platform-specs-and-validation` couvre la validation des publications (via WoopSocial) mais **ne contient
pas les dimensions d'image** : celles-ci ont été recoupées sur les pages d'aide des réseaux citées par plusieurs guides à jour.

| Réseau | Format | Taille (px) | Ratio | Notes |
| --- | --- | --- | --- | --- |
| Instagram | Publication carrée | 1080 × 1080 | 1:1 | |
| Instagram | Publication portrait | 1080 × 1350 | 4:5 | |
| Instagram | Publication portrait haute | 1080 × 1440 | 3:4 | ajouté en 2025 |
| Instagram | Story / Reel | 1080 × 1920 | 9:16 | zone de sécurité approximative : ~250 px en haut, ~340 px en bas |
| Instagram | Photo de profil | 320 × 320 | 1:1 | affichée en cercle |
| Facebook | Publication | 1080 × 1350 | 4:5 | (1080 × 1080 aussi accepté) |
| Facebook | Aperçu de lien | 1200 × 630 | 1,9:1 | souvent appelé « 1,91:1 » |
| Facebook | Couverture de page | 851 × 315 | ≈ 2,7:1 | mobile : partie centrale recadrée ; texte au centre |
| Facebook | Photo de profil | 320 × 320 | 1:1 | cercle |
| Facebook | Story | 1080 × 1920 | 9:16 | |
| X | Image de publication | 1200 × 675 | 16:9 | |
| X | En-tête | 1500 × 500 | 3:1 | la photo de profil masque le bas à gauche |
| X | Photo de profil | 400 × 400 | 1:1 | cercle, 2 Mo max |
| LinkedIn | Publication | 1200 × 627 | 1,91:1 | |
| LinkedIn | Bannière de profil | 1584 × 396 | 4:1 | 8 Mo max ; photo de profil en bas à gauche |
| LinkedIn | Couverture de page entreprise | 1512 × 256 | ≈ 5,9:1 | 3 Mo max ; logo en bas à gauche |
| LinkedIn | Photo de profil | 400 × 400 | 1:1 | cercle |
| YouTube | Miniature | 1280 × 720 | 16:9 | 2 Mo max |
| YouTube | Bannière de chaîne | 2560 × 1440 | 16:9 | zone visible partout : 1546 × 423 au centre ; 6 Mo max |
| YouTube | Photo de profil | 800 × 800 | 1:1 | cercle |
| TikTok | Vidéo / photo | 1080 × 1920 | 9:16 | |
| TikTok | Photo de profil | 400 × 400 | 1:1 | cercle |
| Pinterest | Épingle | 1000 × 1500 | 2:3 | |
| Threads | Publication | 1080 × 1350 | 4:5 | |
| WhatsApp | Photo de profil | 500 × 500 | 1:1 | cercle |

Sources consultées (novembre 2026) : guides Buffer, SocialBee et Influencer Marketing Hub (Instagram), Meta via OWOX et Fuser (Facebook),
centre d'aide X (photo de profil) et guides Sked/Fuser (X), Waalaxy et LeanImg (LinkedIn), CollabPals et Visilay (YouTube),
Outfy, Adsap et Clear Cortex (zones de sécurité des stories et reels, qui varient selon les sources).
