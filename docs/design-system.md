# Design system

Vitrine en développement : `npm run dev` puis http://localhost:4321/styleguide/components/

## Identité
- **Motif « touche de clavier »** : bord inférieur plus sombre, qui s'enfonce à l'appui. Utilisé pour les
  pictogrammes d'outils (`Keycap`) et les boutons (`.btn`). C'est le seul élément décoratif fort : le reste reste sobre.
- **Couleur = catégorie** : chaque catégorie a sa teinte (`--cat-*`), visible sur la touche et le soulignement
  du titre de catégorie. Texte blanc ≥ 4,5:1 sur chaque teinte.
- **Typo** : Bricolage Grotesque (titres, noms d'outils ; un seul fichier variable de 41 Ko, axe de graisse) +
  police système pour le texte courant (aucun téléchargement).
- Thème clair et sombre automatiques (`prefers-color-scheme`), sans JS.

## Tokens (`src/styles/tokens.css`)
1. `--ref-*` : valeurs brutes, jamais utilisées directement dans un composant.
2. Sémantiques : `--color-bg|surface|surface-sunken|text|text-muted|border|border-strong|action|action-edge|on-action|link|focus|error|success`,
   `--space-1…16` (base 4 px), `--font-*`, `--radius-control|keycap|panel`, `--duration-*`.
3. Composant : `--keycap-edge-size`, `--panel-padding`.
Le thème sombre ne redéfinit que le niveau 2.

## Composants (`src/components/`)
| Composant | Rôle | Accessibilité |
| --- | --- | --- |
| `Header` / `LanguageSwitcher` | Marque + choix de langue | `aria-current`, `hreflang`, cibles 44 px |
| `Breadcrumbs` | Fil d'Ariane | `nav` nommée, page courante `aria-current` |
| `ToolShell` | Cadre de l'outil, dans le premier écran | `section#tool` nommée, cible du lien d'évitement |
| `FileDrop` | Choisir ou déposer des fichiers ; émet `filedrop` | vrai `input[type=file]` + libellé, erreurs `role=alert` |
| `ResultPanel` | Résultat + actions ; classe `has-result` | région nommée ; annonces via `announce()` |
| `Faq` | Questions fréquentes en `<details>` | natif clavier |
| `RelatedTools` / `ToolCard` | 3 outils proches / carte d'outil | lien unique par carte, icône décorative |
| `Keycap` / `Icon` | Pictogrammes (SVG inline au build) | `aria-hidden` |
| `LangSuggest` | Propose l'autre langue, sans redirection | bandeau fixe (pas de décalage de mise en page) |

Classes utilitaires : `.btn`, `.btn--primary`, `.btn--quiet`, `.field`, `.field__label|hint|error`, `.input`,
`.container`, `.prose`, `.visually-hidden`.

## Règles
- Jamais de couleur, d'espacement ou de rayon en dur dans un composant : toujours un token.
- Cibles tactiles ≥ 44 px. Focus visible partout (`:focus-visible`, 3 px).
- Mouvement seulement en réponse à une action ; `prefers-reduced-motion` coupe les durées.
- Un nouveau composant commun n'entre ici que s'il sert à au moins 2 outils.
