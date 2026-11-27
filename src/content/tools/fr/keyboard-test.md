---
title: 'Test clavier en ligne : touches, AZERTY et ghosting'
description: 'Testez votre clavier en ligne : chaque touche s’allume quand elle fonctionne. Vérifiez le ghosting et les touches qui tapent en double, en AZERTY ou QWERTY.'
h1: 'Test de clavier'
intro: 'Appuyez sur chaque touche pour voir celles qui fonctionnent. Le test compte aussi les touches captées en même temps et repère celles qui tapent en double.'
features:
  - 'Clavier visuel : les touches s’allument à l’appui et restent marquées une fois testées'
  - 'Dispositions AZERTY français, QWERTY américain et britannique, QWERTZ allemand, détectées automatiquement dans Chrome et Edge'
  - 'Test de ghosting : nombre maximal de touches captées en même temps'
  - 'Détection des doubles frappes (moins de 60 ms)'
  - 'Détail de chaque touche : caractère, code et côté gauche ou droit'
  - 'Liste des touches pas encore testées'
faq:
  - question: 'Pourquoi la touche Fn ne s’allume-t-elle pas ?'
    answer: 'La touche Fn est gérée à l’intérieur du clavier. Elle change ce qu’envoient les autres touches, mais elle n’envoie elle-même rien à l’ordinateur : aucun site ni logiciel ne peut la voir. Appuyez sur Fn avec une autre touche pour vérifier que la combinaison fonctionne.'
  - question: 'Le test fonctionne-t-il avec un clavier AZERTY ?'
    answer: 'Oui. Le test lit la position physique de chaque touche, il fonctionne donc avec n’importe quelle disposition. Choisissez « Français (AZERTY) » pour voir les bonnes lettres sur les touches. Dans Chrome et Edge, la disposition est détectée automatiquement.'
  - question: 'Ce que je tape est-il enregistré ?'
    answer: 'Non. Les touches appuyées s’affichent seulement sur cette page et ne sont envoyées nulle part. Seul votre choix de disposition est mémorisé, sur votre appareil.'
  - question: 'Pourquoi Impr. écran et la touche Windows réagissent-elles bizarrement ?'
    answer: 'Le système d’exploitation intercepte certaines touches avant le navigateur. Sous Windows, Impr. écran ne signale que son relâchement, que le test compte quand même. La touche Windows peut ouvrir le menu Démarrer : appuyez sur Échap pour le fermer et revenir sur la page.'
  - question: 'Combien de touches un clavier doit-il capter en même temps ?'
    answer: 'La plupart des claviers de bureau gèrent de 2 à 6 touches à la fois, et seulement certaines combinaisons. Les claviers gamer en « n-key rollover » (NKRO) captent toutes les touches. Si « Touches en même temps » plafonne alors que vous en appuyez davantage, c’est votre clavier qui les bloque : c’est une protection contre le ghosting, pas une panne.'
  - question: 'Peut-on tester le clavier d’un ordinateur portable ?'
    answer: 'Oui. Décochez le pavé numérique si votre portable n’en a pas, pour qu’il ne compte pas dans le total. Certaines touches de portable n’existent qu’en combinaison avec Fn et envoient le code d’une autre touche.'
  - question: 'Peut-on tester un clavier sur téléphone ou tablette ?'
    answer: 'Oui, avec un clavier physique branché en Bluetooth ou en USB. Les claviers affichés à l’écran n’envoient pas de vrais codes de touches et ne peuvent pas être testés ainsi.'
updated: 2026-11-28
---

1. **Cliquez sur le clavier affiché.** Il capte alors toutes les touches, même Tab, Espace et les flèches qui font normalement bouger la page.
2. **Appuyez sur chaque touche.** Elle passe en bleu tant que vous la tenez, puis reste verte une fois qu’elle a fonctionné.
3. **Parcourez tout le clavier**, rangée par rangée. Le compteur indique combien de touches vous avez testées.
4. **Repérez les touches qui ne passent jamais au vert.** Ouvrez *Touches pas encore appuyées* pour en voir la liste complète.

Pour quitter le clavier sans souris, appuyez 3 fois sur Échap.

Si les lettres affichées ne correspondent pas à vos touches, choisissez votre disposition au-dessus du clavier. Le test fonctionne de la même façon dans tous les cas : il lit l’emplacement de chaque touche, pas la lettre qu’elle affiche.

## Test de ghosting et de touches simultanées

On parle de ghosting quand un clavier ignore une touche parce que trop de touches sont déjà enfoncées. Les joueurs le remarquent en courant, sautant et rechargeant en même temps.

Pour le tester, maintenez plusieurs touches ensemble, par exemple Z, Q et Espace, puis ajoutez-en d’autres. *Touches en même temps* affiche le nombre le plus élevé capté par votre clavier. Si une touche que vous tenez reste grise à l’écran, votre clavier ne gère pas cette combinaison.

## Un clavier qui tape deux fois

Un interrupteur usé ou encrassé peut envoyer deux appuis pour une seule pression : on parle de rebond ou de double frappe. Le test chronomètre chaque appui : si une touche revient moins de 60 ms après son relâchement, plus vite qu’un doigt, elle s’entoure de pointillés et *Doubles frappes* augmente.

Pour en avoir le cœur net, tapez lentement une vingtaine de fois sur la touche suspecte. Une seule double frappe peut venir d’un doigt rapide. Une touche qui recommence doit être nettoyée ou son interrupteur remplacé.

## Une touche ne marche plus ?

- **Vérifiez la connexion.** Essayez un autre port USB, ou rechargez et réappairez un clavier sans fil.
- **Nettoyez sous la touche.** Retournez le clavier et secouez-le doucement, ou utilisez une bombe d’air sec.
- **Testez sur un autre ordinateur.** Si la touche y fonctionne, le problème vient d’un réglage ou d’un pilote de votre ordinateur.
- **Vérifiez la langue du clavier** dans les paramètres du système si les touches fonctionnent mais affichent les mauvais caractères.
