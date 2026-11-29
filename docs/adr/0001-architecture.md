# ADR-0001 : Architecture du site

**Statut :** Accepté (28/11/2026)

## Contexte
15 outils gratuits, 100 % statiques, qui visent le trafic Google international. en + fr d'abord, d'autres langues ensuite.
Contraintes : chaque page ne charge que le JS de son outil, outil visible sans défiler, bons Core Web Vitals,
aucun fichier envoyé à un serveur, gabarit SEO identique sur chaque page.

## Décision
- **Astro (sortie `static`) + TypeScript, sans framework d'interface.** Chaque outil est un composant `.astro`
  avec son `<script>` ; Astro n'insère ce script que sur la page qui affiche le composant (vérifié le 28/11/2026
  sur Astro 7.4 avec une route dynamique). Bibliothèques lourdes chargées à la demande (`import()`).
  Preact seulement en exception justifiée, après accord.
- **Langues :** URL `/en/…` et `/fr/…` avec **slugs traduits** (`/fr/generateur-qr-code/`). Le routage i18n
  intégré d'Astro ne gère pas les slugs traduits : routes `src/pages/[lang]/…` + utilitaires `src/i18n/`.
  `/` → 301 vers `/en/` (`public/_redirects`), `x-default` = `/en/`. Pas de redirection automatique selon
  la langue : bandeau de suggestion (`LangSuggest`).
- **Registre unique** `src/tools/registry.ts` : id, catégorie, icône, slugs, noms, résumé, 3 outils proches,
  type schema.org, statut (`live` / `planned`). Accueil, liens internes, JSON-LD, hreflang et sitemap en dérivent.
- **Textes :** éditorial par langue dans `src/content/tools/{lang}/{id}.md` (title, meta, H1, intro, FAQ,
  explication) ; interface commune dans `src/i18n/ui.ts` ; interface de chaque outil dans `strings.ts`
  (typé : une clé manquante casse la compilation).
- **Logique** pure dans `logic.ts` (Vitest), DOM dans `client.ts`.
- **Contrôles après build** : `scripts/check-build.mjs` (1 H1, title et meta uniques, canonique,
  hreflang, JSON-LD, 3 liens « outils proches »).

## Choix par défaut (questions laissées ouvertes à la validation)
| Question | Choix retenu | Où le changer |
| --- | --- | --- |
| Nom et domaine | Domaine : `https://benchbenchtool.com` ; nom « BenchBenchTool » (définitif, 29/11/2026) | `src/site.config.ts` |
| Slugs | Traduits | `registry.ts` |
| Hébergement | Cloudflare Pages (`_redirects`, `_headers`) | — |
| Pub / mesure d'audience | Aucune pub ; Cloudflare Web Analytics (sans cookie) envisagé | à confirmer avant mise en ligne |

## Options écartées
- **Astro + îlots Preact** : +4 Ko par page, confort pour les jeux, pas nécessaire au départ.
- **Next.js en export statique** : runtime ~80 Ko par page, Core Web Vitals moins bons.

## Conséquences
- Ajouter un outil = une entrée de registre + un dossier `src/tools/<id>/` + deux fichiers de contenu.
- Ajouter une langue = un code dans `src/i18n/config.ts` + les textes ; TypeScript signale les manques.
- Les jeux complexes demandent plus de code DOM (machine à états typée).
- Le point 1 de CLAUDE.md (tests de matériel) donne 5 pages distinctes, les tests pour
  joueurs 3, les solitaires 2 : chaque test vise sa propre requête Google.
