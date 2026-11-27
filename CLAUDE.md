# Projet : site de 15 outils en ligne gratuits

## Objectif
Site international qui vise le maximum de trafic Google.
15 outils et jeux gratuits, simples, qui tournent entièrement dans le navigateur (aucun serveur, aucun fichier de l'utilisateur envoyé).

## Les 15 outils (dans l'ordre de priorité)
1. Tests de matériel : clavier, micro, webcam, écran / pixels morts, manette
2. Tests pour joueurs : clics par seconde, temps de réaction, entraînement à la visée
3. Générateur de QR codes gratuits et sans expiration
4. Roue de tirage au sort / tirage de noms
5. Test de vitesse de frappe multilingue (AZERTY, QWERTY, QWERTZ…)
6. Sudoku (niveaux + grille du jour)
7. Mots mêlés par thème, imprimables
8. Convertisseur d'images (HEIC, WebP, AVIF → JPG / PNG)
9. Redimensionner une image aux formats des réseaux sociaux
10. Compteur de mots et de caractères (limites par réseau social)
11. Générateur de polices stylées pour bios (fancy text)
12. Piano virtuel
13. 2048
14. Mahjong solitaire
15. Spider / FreeCell solitaire

## Technique
- Astro + TypeScript, site 100 % statique.
- Chaque page ne charge que le JavaScript de son outil.
- Hébergement statique (Cloudflare, Netlify ou Vercel).
- Langues : anglais et français d'abord, URL du type /en/… et /fr/…, structure prête pour ajouter d'autres langues.

## Règles pour chaque page d'outil
- L'outil est visible et utilisable sans défiler, y compris sur mobile.
- Sous l'outil : une courte explication utile (comment s'en servir, questions fréquentes), écrite pour un humain. Pas de texte de remplissage.
- Un title et une meta description uniques, un seul H1, du balisage JSON-LD adapté, des balises hreflang, une entrée dans le sitemap.
- Des liens vers 3 outils proches du site.
- Accessible : utilisable au clavier, contrastes suffisants, libellés sur les champs.
- Rapide : viser de bons Core Web Vitals.
- Pas de contenu généré en masse. Chaque traduction est relue.
- Toujours terminer un outil complètement (design, textes, SEO, tests) avant de passer au suivant.

## Skills à utiliser
Si un skill de cette liste n'est pas disponible, le signaler au lieu de continuer sans.

| Étape | Skill |
| --- | --- |
| Structure du projet | engineering:architecture |
| Composants communs à tous les outils | design-skills:design-systems |
| Style visuel | frontend-design:frontend-design |
| Comportement des jeux, tests et de la roue | design-skills:interaction-design |
| Textes de l'interface (boutons, erreurs, explications) | design-skills:ux-writing |
| Tailles d'image et limites de caractères des réseaux sociaux | social-media-skills:platform-specs-and-validation |
| Mots-clés de chaque outil | rampstack-seo:seo-keyword |
| SEO de chaque page | searchfit-seo:on-page-seo, searchfit-seo:schema-markup |
| Traductions | searchfit-seo:content-translation |
| Liens internes | searchfit-seo:internal-linking |
| SEO technique (sitemap, hreflang, vitesse, robots.txt) | rampstack-seo:seo-technical |
| Visibilité dans les réponses des IA | social-media-skills:ai-search-optimization |
| Ergonomie | ux-ui-audit:ux-ui-audit |
| Accessibilité | design-skills:accessibility-audit |
| Tests et relecture du code | engineering:testing-strategy, engineering:code-review |
| Avant chaque mise en ligne | engineering:deploy-checklist |