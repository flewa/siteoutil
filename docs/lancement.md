# Textes de lancement (brouillons à publier soi-même)

Rédigés le 29/11/2026 pour les 13 outils en ligne. **Avant de publier :**
- **Nom** : le site s'appelle « Toolbench » mais le domaine est benchbenchtool.com. Choisir le nom définitif et remplacer
  « Toolbench » ci-dessous (et dans `src/site.config.ts`) : se présenter sous un nom puis en changer coûte cher.
- **Règles de chaque communauté** : les relire juste avant de poster (autopromotion, jour autorisé, flair). Elles changent souvent.
- **Vérité des promesses** : « sans pub » et « rien n'est envoyé » sont vrais aujourd'hui ; à retirer si cela change.
- Un message par communauté, adapté, à quelques jours d'écart ; répondre soi-même aux commentaires dans les premières heures.

Outils en ligne : test de clavier, de micro, de webcam, de pixels morts, de manette, de clics par seconde (CPS), de temps de
réaction, générateur de QR code, roue aléatoire, test de vitesse de frappe, sudoku, convertisseur d'images (HEIC, WebP, AVIF),
redimensionnement pour les réseaux sociaux.

---

## Product Hunt (anglais)

**Name** : Toolbench

**Tagline** (60 caractères max) :
> 13 free browser tools that never upload your files

**Description** (260 caractères max) :
> Test your keyboard, mic, webcam, gamepad and screen. Convert iPhone HEIC photos, crop images for every social network, make QR codes that never expire. Everything runs in your browser: no upload, no account, no ads.

**Topics** : Productivity, Design Tools, Privacy

**First comment (maker)** :
> Hi Product Hunt! I kept landing on "free online tools" that wanted my email, uploaded my photos to a server, or buried the tool under ads. So I built the version I wanted: each tool loads in about 70 KB, works on a phone, and does everything on your device.
>
> A few things I'm proud of:
> - The gamepad test measures stick drift at rest in percent and suggests a dead zone.
> - The HEIC converter decodes iPhone photos right in the browser (WebAssembly), strips the GPS location, and zips the results.
> - The social media resizer knows 25 formats with their safe zones (story bands, profile circles, the YouTube banner area that shows on every device).
> - QR codes are plain static codes: they keep working forever, no redirect service in between.
>
> It's available in English and French. I'd love to hear which tool you'd want next.

---

## AlternativeTo (anglais)

**Description** :
> Toolbench is a set of free tools that run entirely in the browser: hardware tests (keyboard, microphone, webcam, dead pixels, gamepad drift), gamer tests (clicks per second, reaction time, typing speed), a QR code generator, a wheel spinner, sudoku, an image converter (HEIC, WebP, AVIF to JPG or PNG) and a social media image resizer. No sign-up, no upload, no ads.

**Tags** : privacy, no-registration, browser-based, image-converter, qr-code-generator, keyboard-tester

**Ajouter comme alternative à** (une entrée par outil comparable) : KeyboardTester.com, Monkeytype (frappe), Human Benchmark
(réaction), un convertisseur HEIC en ligne, un générateur de QR code, un outil de recadrage pour réseaux sociaux.

---

## BetaList

BetaList vise les **startups avant leur lancement** : un site d'outils gratuits déjà en ligne a peu de chances d'être retenu.
Priorité basse ; si vous tentez, reprendre la description AlternativeTo.

---

## Hacker News — « Show HN » (anglais)

**Titre** :
> Show HN: Browser tools that do everything client-side (HEIC converter, gamepad drift test, QR codes)

**Texte** :
> I built a small site of 13 everyday tools where nothing leaves the browser. Each page is static (Astro), loads only its own script (about 70 KB in total, Lighthouse 100 on mobile), and works without an account.
>
> Some details that might interest HN:
> - HEIC decoding uses libheif compiled to WebAssembly in a worker, loaded only when you drop the first HEIC file. Re-encoding through canvas drops all metadata, GPS included.
> - The QR codes are static: no shortener or redirect, so they never expire.
> - The gamepad test reads the Gamepad API and reports resting stick offset, which is how drift shows up.
> - Everything is keyboard-accessible and checked with axe in light and dark modes.
>
> Feedback on what's broken or missing is very welcome.

---

## Reddit (anglais)

Un message qui **résout un problème** passe mieux qu'une annonce du site. Poster un seul outil à la fois, là où il est utile.

### r/SideProject
**Titre** : I built 13 free browser tools that never upload your files
> Over the past weeks I built a set of tools I kept needing: keyboard/mic/webcam/gamepad tests, a dead pixel test, CPS and reaction time tests, a typing test, a QR code generator, sudoku, a HEIC→JPG converter and a social media image resizer. Everything runs in the browser: no account, no upload, no ads. English and French. What would you add?
>
> (lien)

### r/webdev (seulement le samedi, fil « Showoff Saturday »)
> Static Astro site, one script per page, Lighthouse 100 on mobile. The fun part was decoding iPhone HEIC photos client-side with libheif (WASM in a worker) under a strict CSP, and a crop tool that works with drag, pinch, wheel, keyboard and sliders. Happy to talk about any of it.

### Communautés manettes (ex. r/PS5, r/XboxSeriesX, r/NintendoSwitch — vérifier les règles)
Répondre plutôt dans les fils où quelqu'un demande comment vérifier un drift :
> You can check it without installing anything: open (lien vers le test de manette), plug the controller in, press a button, then use “Measure stick drift” and put the controller down for 5 seconds. It shows how far each stick sits from the centre at rest, in percent, with a suggested dead zone.

### r/pcmasterrace / r/MechanicalKeyboards (règles d'autopromotion strictes)
Même principe : répondre aux questions sur le ghosting ou une touche morte avec le lien du test de clavier, sans message d'annonce.

---

## Communautés francophones

### Forums matériel (Hardware.fr, forum Hardware de jeuxvideo.com…)
Répondre aux sujets « ma manette drift ? », « une touche ne marche plus », « pixel mort sur écran neuf » :
> Vous pouvez vérifier sans rien installer : (lien). Branchez la manette, appuyez sur un bouton, puis « Mesurer la dérive » en posant la manette 5 secondes : la page donne l'écart de chaque joystick au repos, en pourcentage, et une zone morte conseillée. Tout se passe dans le navigateur, rien n'est envoyé.

### Présentation courte (réseaux, Discord, signature)
> J'ai créé (nom), 13 outils gratuits qui fonctionnent dans le navigateur : tests de clavier, micro, webcam, manette et écran, convertisseur HEIC en JPG, redimensionnement d'images pour les réseaux sociaux, QR codes sans expiration, test de frappe, sudoku… Sans inscription, sans pub, et vos fichiers ne quittent jamais votre appareil. (lien)
