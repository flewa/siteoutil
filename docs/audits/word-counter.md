# Audits — Compteur de mots et de caractères (01/12/2026)

Pages : `/en/word-counter/`, `/fr/compteur-de-mots/`. Viewports : 320 × 640, 375 × 667, 1280 × 800. Clair et sombre.

## Sources des limites
Le skill `social-media-skills:platform-specs-and-validation` ne donne que Threads ≈ 500 et Bluesky ≈ 300 (il valide des publications
via WoopSocial) ; les 20 limites viennent de guides à jour et de la documentation de X, datées et sourcées dans
`docs/specs/text-limits.md` (**à revérifier en mars 2027**). Changements récents pris en compte : Instagram limité à **5 hashtags**
depuis le 18/12/2025 (30 avant) ; légende TikTok à **4 000** dans l'appli (2 200 via les outils de programmation). Un test vérifie que
le tableau des deux pages suit exactement les limites de l'outil.

## Choix
- Caractères = graphèmes (`Intl.Segmenter`) : drapeau, famille, lettre + accent combinant = 1.
- Mots = suites séparées par des espaces contenant une lettre ou un chiffre (comme un traitement de texte) : « l'arbre », « arc-en-ciel » = 1.
- X pondéré comme twitter-text : latin 1, emoji / drapeaux / touches et CJK 2, lien 23 (avec protocole, www. ou domaine nu courant), NFC.
- SMS : alphabet GSM 7 bits (caractères étendus comptés 2), passage en Unicode dès un caractère hors GSM (emoji, « œ », « ç »
  minuscule) : 160 / 153 ou 70 / 67, nombre de messages.
- Lecture 230 mots/min (lecture silencieuse adulte), parole 140 mots/min ; présentés comme des estimations.
- Texte gardé dans le navigateur (brouillon), « Effacer » annulable plutôt qu'une confirmation.

## Défauts trouvés et corrigés
| # | Gravité | Constat | Correction |
| --- | --- | --- | --- |
| 1 | Majeur | Un drapeau (🇫🇷) comptait 4 pour X au lieu de 2 : les indicateurs régionaux ne sont pas des « pictogrammes » Unicode. | Drapeaux et touches « 1️⃣ » comptés comme emoji. Test unitaire. |
| 2 | Majeur, **tout le site** | À 320 px, le tableau des limites élargissait la page de 23 px (colonnes au mot le plus long + marges). | Tableaux des pages plus serrés sous 30 rem, mots longs coupés (`hyphens`, `overflow-wrap`) — vaut pour tous les tableaux du site. |

## Ergonomie
- Sur téléphone, la zone de texte et les deux premiers comptes (mots, caractères) sont visibles sans défiler ; les limites suivent.
- Note : la ligne SMS affiche « 145 / 70 » au-delà d'un message, avec « 3 SMS » dessous : ce n'est pas une erreur (pas de rouge).
- Mise à jour une fois par image (`requestAnimationFrame`), enregistrement du brouillon 400 ms après la dernière frappe.

## Accessibilité (WCAG 2.2 AA)
Vérifié conforme : zone de texte avec libellé et aide liée, comptes en liste de définitions (`dl`) avec un titre caché, limites en
liste avec réseau, usage et état **écrits** (« 1 too many », « encore 575 ») et pas seulement en couleur ; rien n'est annoncé à chaque
frappe (trop bavard) ; « Texte effacé » annoncé, focus sur Annuler puis retour dans la zone de texte ; 320 px sans défilement
horizontal. axe : 0 violation (clair et sombre, avec des limites dépassées).

## Tests
10 tests unitaires (mots, graphèmes, phrases, paragraphes, temps, hashtags, X pondéré, SMS, noms des limites, cohérence des
tableaux EN/FR). 8 scénarios Playwright × 2 appareils : comptes en direct, X (lien et emoji), dépassement en rouge et nombres
groupés, 5 hashtags, SMS et Unicode, brouillon gardé + effacement annulable, français, axe + 320 px.

## Vitesse (Lighthouse mobile, Edge)
| Page | Perf. | Access. | Bonnes pratiques | SEO | LCP | CLS | TBT | Poids |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| /en/word-counter/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms | 65 Ko |
| /fr/compteur-de-mots/ | 100 | 100 | 100 | 100 | 1,5 s | 0 | 0 ms | 65 Ko |

JS de l'outil : 2,4 Ko compressés. Sitemap, hreflang, JSON-LD (WebApplication, FAQPage) vérifiés ; outils proches : frappe,
redimensionnement, CPS (le générateur de polices prendra sa place à sa sortie).
