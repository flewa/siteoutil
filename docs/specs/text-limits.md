# Limites de texte des réseaux — vérifiées le 01/12/2026

Source de vérité de `src/tools/word-counter/limits.ts`. **À revérifier chaque trimestre** (prochaine fois : mars 2027).

Le skill `social-media-skills:platform-specs-and-validation` ne donne que deux valeurs (Threads ≈ 500, Bluesky ≈ 300) ; le reste
a été recoupé sur des guides à jour (overads, bulkpublish, zeroutil, post2all) et la documentation développeur de X (twitter-text).

| Réseau | Champ | Limite | Comptage | Notes |
| --- | --- | --- | --- | --- |
| X | Publication | 280 | pondéré | latin = 1, emoji et CJK = 2, lien = 23 quel que soit sa longueur ; 25 000 avec Premium |
| X | Bio | 160 | caractères | |
| Bluesky | Publication | 300 | graphèmes | |
| Threads | Publication | 500 | caractères | |
| Mastodon | Publication | 500 | caractères | valeur par défaut des serveurs, certains l'augmentent |
| Instagram | Légende | 2 200 | caractères | ~125 visibles avant « plus » |
| Instagram | Hashtags | **5** | nombre | limite à 5 par publication et reel depuis le 18/12/2025 (avant : 30) |
| Instagram | Bio | 150 | caractères | |
| TikTok | Légende | 4 000 | caractères | 2 200 via les outils de programmation (API) |
| TikTok | Bio | 80 | caractères | |
| LinkedIn | Publication | 3 000 | caractères | ~210 visibles avant « voir plus » |
| LinkedIn | Titre du profil | 220 | caractères | |
| LinkedIn | Infos (À propos) | 2 600 | caractères | |
| YouTube | Titre | 100 | caractères | |
| YouTube | Description | 5 000 | caractères | |
| Pinterest | Titre d'épingle | 100 | caractères | |
| Pinterest | Description | 500 | caractères | 800 via l'API ; 500 retenu (marche partout) |
| Google | Titre de page | ≈ 60 | caractères | coupé selon la largeur en pixels (~600 px) : repère, pas une limite |
| Google | Meta description | ≈ 160 | caractères | idem |
| SMS | Message | 160 / 70 | segments | 160 caractères GSM 7 bits (153 par segment au-delà) ; dès qu'un caractère hors GSM (emoji, « œ », « ç » majuscule…) : 70 (67 par segment) |

Sources : [overads](https://overads.io/blog/social-media-character-limits), [bulkpublish](https://www.bulkpublish.com/blog/social-media-character-limits/),
[zeroutil](https://zeroutil.com/blog/character-limits-social-2026/), [post2all](https://www.post2all.com/guides/social-media-character-limits),
[comptage pondéré de X](https://twitterapi.io/blog/tweet-character-count), [TikTok 4 000](https://linklay.io/guides/kb/tiktok-caption-character-limit),
[Pinterest 500 / 800](https://www.lilachbullock.com/pinterest-pin-description-limit/), [Instagram 5 hashtags](https://www.postdaily.app/blog/instagram-hashtag-limit).
