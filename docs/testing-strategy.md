# Stratégie de tests

| Niveau | Outil | Commande | Ce qui est couvert |
| --- | --- | --- | --- |
| Unitaire | Vitest | `npm test` | Logique pure de chaque outil (`logic.ts`), registre, utilitaires. Pour le QR code : aller-retour réel encodage → pixels → décodage par jsQR. |
| Après build | `scripts/check-build.mjs` | `npm run build` | 1 H1, title et meta uniques, canonique, hreflang, JSON-LD, 3 outils proches, typographie française, sitemap = pages indexables, robots.txt, budget JS (accueil ≤ 3 Ko, outil ≤ 60 Ko compressés). |
| Bout en bout | Playwright sur Microsoft Edge installé | `npm run test:e2e` (après `npm run build`) | Parcours complet jusqu'au fichier téléchargé et décodé, clavier, erreurs, outil utilisable sans défiler (375 × 667), pas de débordement à 320 px, cibles ≥ 24 px, axe WCAG 2.2 AA en clair et en sombre, EN et FR. |
| Mesure | Lighthouse (Edge, mobile) | voir ci-dessous | Core Web Vitals de laboratoire. |

Tout lancer : `npm run test:all`.

Lighthouse :
```bash
CHROME_PATH="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" npx lighthouse http://localhost:4322/en/qr-code-generator/ --chrome-flags="--headless=new" --view
```

## Règles pour chaque nouvel outil
- La logique sans DOM va dans `logic.ts` et a ses tests unitaires (cas limites, erreurs).
- Un fichier `tests/e2e/<outil>.spec.ts` couvre : premier écran mobile, parcours principal jusqu'au résultat,
  clavier, au moins un cas d'erreur, axe clair/sombre, 320 px.
- Pas de test sur le code du framework ni sur des getters triviaux.
