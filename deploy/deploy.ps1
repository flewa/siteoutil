# Construit le site et l'envoie sur le serveur (PowerShell, depuis la racine du projet).
# Exemple : .\deploy\deploy.ps1 -Server root@ADRESSE_IP_DU_SERVEUR
# Le site en ligne est remplacé d'un coup : l'ancienne version est gardée dans /var/www/benchbenchtool.old.
param(
    [Parameter(Mandatory = $true)][string]$Server,
    [string]$Target = '/var/www/benchbenchtool'
)
$ErrorActionPreference = 'Stop'

npm run build
if ($LASTEXITCODE -ne 0) { throw 'Le build a échoué : rien n''a été envoyé.' }

$archive = Join-Path $env:TEMP 'benchbenchtool-site.tgz'
tar -czf $archive -C dist .
if ($LASTEXITCODE -ne 0) { throw 'Impossible de créer l''archive.' }

scp $archive "${Server}:/tmp/benchbenchtool-site.tgz"
if ($LASTEXITCODE -ne 0) { throw 'Envoi impossible (scp).' }

$remote = @"
set -e
rm -rf $Target.new
mkdir -p $Target.new
tar -xzf /tmp/benchbenchtool-site.tgz -C $Target.new
rm -f /tmp/benchbenchtool-site.tgz
rm -rf $Target.old
if [ -d $Target ]; then mv $Target $Target.old; fi
mv $Target.new $Target
restorecon -R $Target
echo 'Site en ligne mis à jour.'
"@
ssh $Server ($remote -replace "`r", '')
if ($LASTEXITCODE -ne 0) { throw 'La mise à jour sur le serveur a échoué.' }
