# Mots-clés — Générateur de QR code

Date : 28/11/2026. Méthode : inspection des SERP (pas d'outil de volumes disponible) — les volumes sont des
**ordres de grandeur** (TH très haut, H haut, M moyen, B bas). À recaler avec Search Console après 2 à 3 mois.

## Lecture des SERP
- « qr code generator » : tenu par qr-code-generator.com, QR Code Monkey, QR Tiger (domaines très forts). Hors de portée au début.
- « free qr code generator no expiration / no sign up » : page 1 remplie de petits sites récents (qrstuff, openqr.tech,
  qrlifetime, qrtrac, qrforever…) → **accessible**. L'intention est transactionnelle (« je veux faire mon code maintenant »).
- Les questions « do qr codes expire », « static vs dynamic » sont informationnelles et nourrissent la FAQ.
- Peur répandue : les générateurs « gratuits » à QR dynamique qui cessent de fonctionner après 14–30 jours. **C'est notre argument** :
  code statique, données dans le motif, généré dans le navigateur.
- Wi-Fi : SERP dédiée et forte demande (« wifi qr code generator », « qr code wifi »). Une page à part plus tard serait possible ;
  pour l'instant, onglet Wi-Fi sur la même page + section dédiée dans le texte.

## Cluster principal (EN) — page `/en/qr-code-generator/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| free qr code generator | Transactionnelle | TH | **Principal** |
| qr code generator | Transactionnelle | TH | Secondaire (à long terme) |
| free qr code generator no expiration | Transactionnelle | M | Secondaire — angle différenciant |
| qr code generator no sign up | Transactionnelle | M | Secondaire |
| qr code that never expires / permanent qr code | Transactionnelle | B–M | Secondaire |
| qr code generator no watermark | Transactionnelle | B | Secondaire |
| url to qr code / qr code for a link | Transactionnelle | H | Secondaire (onglet Lien par défaut) |
| wifi qr code generator | Transactionnelle | H | Secondaire (onglet Wi-Fi) |
| qr code generator with logo | Transactionnelle | H | Secondaire (option logo) |
| qr code svg | Transactionnelle | B | Secondaire (export SVG) |
| vcard qr code / contact qr code | Transactionnelle | M | Secondaire (onglet Contact) |
| email qr code, sms qr code | Transactionnelle | B | Longue traîne |
| do qr codes expire | Informationnelle | M | FAQ |
| static vs dynamic qr code | Informationnelle | M | FAQ |
| how to make a qr code | Informationnelle | H | Mode d'emploi |
| what size should a qr code be printed | Informationnelle | B | FAQ |

## Cluster principal (FR) — page `/fr/generateur-qr-code/`
| Mot-clé | Intention | Volume | Rôle |
| --- | --- | --- | --- |
| générateur qr code / générateur de qr code | Transactionnelle | H | **Principal** |
| qr code gratuit | Transactionnelle | H | Secondaire |
| créer un qr code (gratuit) | Transactionnelle | H | Secondaire (verbe d'action : H1/intro) |
| qr code gratuit sans expiration / qr code permanent | Transactionnelle | M | Secondaire — angle différenciant |
| qr code sans inscription | Transactionnelle | B | Secondaire |
| qr code wifi | Transactionnelle | M–H | Secondaire (onglet Wi-Fi) |
| qr code avec logo | Transactionnelle | M | Secondaire (option logo) |
| qr code lien / qr code url | Transactionnelle | M | Secondaire |
| est-ce qu'un qr code expire | Informationnelle | B | FAQ |
| qr code statique ou dynamique | Informationnelle | B | FAQ |

## Priorités (Opportunité + Adéquation − Difficulté)
| Cluster | Opp. | Adéq. | Diff. | Score |
| --- | --- | --- | --- | --- |
| Gratuit + sans expiration + sans inscription | 4 | 5 | 3 | **6** |
| Wi-Fi | 4 | 4 | 3 | 5 |
| Avec logo | 4 | 4 | 4 | 4 |
| Tête « qr code generator » | 5 | 5 | 5 | 5 (long terme) |

## Conséquences pour l'outil et la page
- Types de contenu : **Lien** (par défaut), **Texte**, **Wi-Fi**, **E-mail**, **SMS**, **Contact (vCard)**.
- Options : couleurs (avec contrôle de contraste pour que le code reste lisible), **logo** facultatif (correction d'erreur élevée forcée),
  taille, marge, niveau de correction ; export **PNG** et **SVG**.
- Title/H1 : « free/gratuit » + « QR code generator/générateur de QR code » ; meta : « no expiration », « no sign-up », « Wi-Fi », « logo ».
- FAQ : expiration (statique vs dynamique), sécurité du Wi-Fi dans un QR, taille d'impression, logo, contraste/couleurs, données privées.
- Slugs confirmés : `qr-code-generator` / `generateur-qr-code`.
