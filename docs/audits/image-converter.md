# Audits — Convertisseur d'images (28/11/2026)

Pages : `/en/image-converter/`, `/fr/convertisseur-image/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.
Méthode : captures Playwright (le panneau d'aperçu ne permet pas de choisir un fichier), texte de la page, Playwright + axe,
avec la **CSP de production** (`public/_headers`) rejouée sur toutes les réponses du serveur de test.
Fichiers réels : `tests/fixtures/example.heic` et `example.avif` (dépôt officiel de libheif, téléchargés avec l'accord de l'utilisateur).

## Choix techniques
- Formats reconnus par leur signature (octets de tête), pas par l'extension.
- Décodage natif (`createImageBitmap`, orientation EXIF appliquée) ; HEIC et, en secours, AVIF via **libheif-js 1.23.5**
  (LGPL-3.0, WebAssembly 484 Ko compressés) dans un worker, chargé seulement au premier HEIC. Copié dans `public/vendor/` au build
  (`scripts/copy-vendor.mjs`, non versionné). CSP : ajout de `'wasm-unsafe-eval'` (sinon le WebAssembly est refusé).
- Encodage par canevas : JPG (fond blanc) ou PNG ; le réencodage ne garde aucune métadonnée.
- ZIP avec fflate (MIT), fichiers rangés sans recompression.

## Défauts trouvés par les tests
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Critique | Le décodeur HEIC ne démarrait jamais : `onRuntimeInitialized` est appelé pendant l'appel à `libheif()` lui-même (« Cannot access 'lib' before initialization »). Toute photo HEIC aurait échoué en ligne. | Résolution différée dans le worker. Test sur une vraie photo HEIC, sous la CSP de production. |
| 2 | Majeur | Après un changement de format ou de qualité, chaque image gardait son ancien statut (ancienne taille) jusqu'à sa reconversion. | Statut remis à « En attente… ». |
| 3 | Mineur | Un HEIC abîmé pouvait laisser le module WebAssembly hors d'usage jusqu'au rechargement de la page. | Worker remplacé après une erreur de décodage (testé : HEIC tronqué puis HEIC valide). |
| 4 | Note | « 850 byte » : Intl n'accorde pas l'unité octet en anglais. | Tailles toujours en ko au minimum. |

## Ergonomie
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Note | Deux mentions de confidentialité proches (métadonnées retirées, et « rien n'est envoyé » de la page). | Gardées : elles disent deux choses différentes. |
| 2 | Note | Un fichier converti en JPG est souvent **plus lourd** que l'original HEIC ou AVIF (+54 % sur l'AVIF d'exemple). | Expliqué dans la FAQ (le JPG compresse moins bien), taille avant/après affichée. |

## Accessibilité (WCAG 2.2 AA)
| # | Critère | Constat | Correction |
| --- | --- | --- | --- |
| 1 | 2.5.3 / 4.1.2 | La valeur « 90 % » faisait partie du nom accessible du curseur, qui changeait à chaque cran. | Valeur affichée à côté du libellé, masquée aux lecteurs d'écran (la valeur du curseur est déjà annoncée). |
| 2 | 4.1.3 | Le chargement du décodeur HEIC (quelques secondes sur téléphone) n'était pas annoncé. | Annoncé une fois. |

Vérifié conforme : vrai champ de fichier libellé (zone de dépôt commune), radios JPG/PNG avec aide liée, erreurs écrites en toutes lettres
(pas seulement en rouge), liens « Télécharger nom.jpg », aperçus avec texte alternatif, `aria-busy` pendant la conversion, annonces
(image convertie, toutes converties, échec, liste vidée), focus sur l'image suivante après « Retirer » et sur le choix de fichiers après
« Tout effacer ». axe : 0 violation (EN clair, FR sombre, avant et après conversion, avec une erreur affichée).

## Tests
28 tests Playwright : PNG → JPG (fond blanc mesuré), PNG (transparence gardée), reconversion au changement de format, réglages
mémorisés, **HEIC réel sous CSP de production** (1280 × 854), AVIF réel, fichier non image, décodeur indisponible, HEIC abîmé puis
valide, **métadonnées retirées** (JPG avec bloc Exif GPS → plus de bloc Exif), qualité plus basse = fichier plus léger, ZIP (noms uniques,
contenu vérifié), retirer / tout effacer et focus, français, axe, 320 px. 9 tests unitaires (signatures, dont les vrais fichiers).

## Relecture de code
- Champs inutilisés retirés ; worker remplacé après une erreur (voir défaut 3).
- Limite connue : le ZIP est construit en mémoire (copie des fichiers) ; pour des centaines de photos sur téléphone, le téléchargement
  un par un reste possible.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/image-converter/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms | 69 Ko |
| /fr/convertisseur-image/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 30 ms | 69 Ko |

JS de la page : 8,5 Ko compressés ; décodeur HEIC (≈ 510 Ko) chargé seulement au premier HEIC. Sitemap et hreflang vérifiés.

## À faire sur le serveur
La configuration nginx a changé (CSP avec `'wasm-unsafe-eval'`, type MIME `.wasm`) : recopier les deux fichiers de `deploy/nginx/`
puis `nginx -t && systemctl reload nginx`, sinon la conversion HEIC échoue en ligne.
