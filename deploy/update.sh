#!/usr/bin/env bash
# À lancer SUR LE SERVEUR : récupère le code sur GitHub, construit le site et remplace la version en ligne.
# L'ancienne version reste dans /var/www/benchbenchtool.old (retour en arrière possible).
set -euo pipefail

REPO=https://github.com/flewa/siteoutil.git
SRC=/opt/siteoutil
TARGET=/var/www/benchbenchtool

if [ -d "$SRC/.git" ]; then
  git -C "$SRC" fetch --depth 1 origin main
  git -C "$SRC" reset --hard origin/main
else
  git clone --depth 1 "$REPO" "$SRC"
fi

cd "$SRC"
npm ci --no-audit --no-fund
npm run build

rm -rf "$TARGET.new"
cp -r dist "$TARGET.new"
rm -rf "$TARGET.old"
if [ -d "$TARGET" ]; then mv "$TARGET" "$TARGET.old"; fi
mv "$TARGET.new" "$TARGET"
restorecon -R "$TARGET" 2>/dev/null || true

# Bing et les autres moteurs IndexNow : pages nouvelles ou modifiées depuis la version précédente.
node scripts/indexnow.mjs "$TARGET" "$TARGET.old" || echo "IndexNow : signalement impossible (sans effet sur le site)."

echo "Site en ligne mis à jour (version $(git rev-parse --short HEAD))."
