# Mise en ligne sur le VPS IONOS (AlmaLinux 9 + nginx)

Le site est 100 % statique : nginx sert le dossier `dist/` produit par `npm run build`. Aucune base de données, aucun Node sur le serveur.

Remplacez `IP` par l'adresse du serveur (panneau IONOS, colonne IP).

## 1. Nom de domaine (une fois)

Dans la zone DNS de `benchbenchtool.com` :

| Type | Nom | Valeur |
| --- | --- | --- |
| A | `@` | `IP` |
| A | `www` | `IP` |

Supprimez un éventuel enregistrement **AAAA** qui pointerait ailleurs (sinon une partie des visiteurs arriverait sur une autre machine).
La propagation prend de quelques minutes à quelques heures : `nslookup benchbenchtool.com` doit renvoyer `IP`.

## 2. Pare-feu IONOS (une fois)

Panneau IONOS → Serveurs & Cloud → Réseau → Politiques de pare-feu : vérifiez que les ports **80 (HTTP)** et **443 (HTTPS)** sont ouverts
pour le serveur, en plus du 22 (SSH).

## 3. Préparer le serveur (une fois)

Connexion depuis PowerShell : `ssh root@IP` (le mot de passe initial est dans le panneau IONOS, « Afficher mot de passe »).
Puis, sur le serveur :

```sh
dnf -y update
dnf -y install nginx epel-release
dnf -y install certbot python3-certbot-nginx
systemctl enable --now nginx
firewall-cmd --permanent --add-service=http --add-service=https
firewall-cmd --reload
mkdir -p /var/www/benchbenchtool
```

Depuis le PC (PowerShell, à la racine du projet), envoyez la configuration nginx :

```powershell
scp deploy\nginx\benchbenchtool.com.conf root@IP:/etc/nginx/conf.d/
scp deploy\nginx\benchbenchtool-headers.conf root@IP:/etc/nginx/
```

Puis, sur le serveur : `nginx -t` doit répondre « syntax is ok » et « test is successful », puis `systemctl reload nginx`.

## 4. Mettre le site en ligne (à chaque mise à jour)

### Méthode conseillée : le serveur récupère le code sur GitHub

Une fois (sur le serveur) : installer git et Node.js 24 (le site demande Node 22.23 ou plus récent ; on prend la version officielle
de nodejs.org, vérifiée par sa somme de contrôle).

```sh
dnf -y install git tar xz
cd /tmp
curl -fsSLO https://nodejs.org/dist/latest-v24.x/SHASUMS256.txt
FILE=$(grep 'linux-x64.tar.xz' SHASUMS256.txt | awk '{print $2}')
curl -fsSLO "https://nodejs.org/dist/latest-v24.x/$FILE"
sha256sum -c --ignore-missing SHASUMS256.txt
tar -xJf "$FILE" -C /usr/local --strip-components=1
node -v
```

Puis, à chaque mise à jour du site (sur le serveur) :

```sh
curl -fsSL https://raw.githubusercontent.com/flewa/siteoutil/main/deploy/update.sh | bash
```

Le script (`deploy/update.sh`) récupère la dernière version de la branche `main`, installe les dépendances, construit le site et remplace
la version en ligne d'un coup.

### Autre méthode : envoyer depuis le PC


Depuis le PC, à la racine du projet :

```powershell
.\deploy\deploy.ps1 -Server root@IP
```

Le script construit le site, l'envoie, et remplace la version en ligne d'un coup (l'ancienne reste dans `/var/www/benchbenchtool.old`
pour revenir en arrière : `mv` inverse). Si PowerShell refuse d'exécuter le script :
`powershell -ExecutionPolicy Bypass -File .\deploy\deploy.ps1 -Server root@IP`.

## 5. HTTPS (une fois, quand le DNS pointe vers le serveur)

Sur le serveur :

```sh
certbot --nginx -d benchbenchtool.com -d www.benchbenchtool.com --redirect
```

Certbot obtient le certificat Let's Encrypt, ajoute le bloc HTTPS et la redirection http → https, et renouvelle tout seul
(`systemctl list-timers | grep certbot` pour le vérifier).

## 6. Vérifier

- `https://benchbenchtool.com/` redirige vers `/en/` ; `https://benchbenchtool.com/fr/sudoku` redirige vers `/fr/sudoku/`.
- Une adresse inconnue affiche la page 404 du site.
- `https://benchbenchtool.com/sitemap.xml` et `/robots.txt` répondent.
- Les tests de webcam et de micro demandent l'autorisation (il faut HTTPS).
- PageSpeed Insights sur 2 ou 3 pages ; puis déclarer le site et le sitemap dans Google Search Console.

## Sécurité conseillée

- Utilisez une clé SSH plutôt que le mot de passe : `ssh-keygen -t ed25519` sur le PC, puis ajoutez le contenu de
  `%USERPROFILE%\.ssh\id_ed25519.pub` à `/root/.ssh/authorized_keys` sur le serveur. Ensuite, désactivez la connexion par mot de passe
  (`PasswordAuthentication no` dans `/etc/ssh/sshd_config`, puis `systemctl restart sshd`), **après** avoir vérifié que la clé fonctionne.
- Changez le mot de passe root initial (`passwd`).
- Mises à jour automatiques : `dnf -y install dnf-automatic && systemctl enable --now dnf-automatic-install.timer`.
