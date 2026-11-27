import type { Locale } from './config';

/** Textes communs à toutes les pages. Chaque langue doit fournir toutes les clés. */
const en = {
  'site.tagline': 'Free tools that run in your browser',
  'nav.home': 'Home',
  'nav.skip': 'Skip to the tool',
  'nav.skipMain': 'Skip to content',
  'nav.breadcrumb': 'Breadcrumb',
  'nav.language': 'Language',
  'home.title': 'Free online tools: hardware tests, games, QR codes',
  'home.description':
    'Free tools that run in your browser: keyboard, mic and webcam tests, QR code generator, image converter, sudoku, solitaire and more. Nothing to install, nothing uploaded.',
  'home.h1': 'Free tools that run in your browser',
  'home.intro':
    'Test your hardware, make a QR code, convert an image or play a quick game. Everything happens on your device: no sign-up, no upload.',
  'home.soon': 'Coming soon',
  'tool.howto': 'How to use it',
  'tool.faq': 'Frequently asked questions',
  'tool.related': 'Related tools',
  'tool.privacy': 'Runs in your browser. Nothing is uploaded.',
  'file.choose': 'Choose a file',
  'file.chooseMany': 'Choose files',
  'file.orDrop': 'or drop it here',
  'file.orDropMany': 'or drop them here',
  'file.dropNow': 'Drop to add',
  'file.wrongType': 'This file type isn’t supported. Use one of these: {types}.',
  'file.someSkipped': 'Some files were skipped because their type isn’t supported. Accepted: {types}.',
  'result.empty': 'Your result will appear here.',
  'lang.suggest': 'This page is also available in English.',
  'lang.suggestOpen': 'Read in English',
  'lang.dismiss': 'Dismiss',
  'footer.privacy': 'All tools run on your device. Files you open are never sent anywhere.',
  '404.title': 'Page not found',
  '404.text': 'This page doesn’t exist or has moved.',
  '404.back': 'See all tools',
};

export type UiKey = keyof typeof en;

const fr: Record<UiKey, string> = {
  'site.tagline': 'Des outils gratuits qui tournent dans votre navigateur',
  'nav.home': 'Accueil',
  'nav.skip': 'Aller à l’outil',
  'nav.skipMain': 'Aller au contenu',
  'nav.breadcrumb': 'Fil d’Ariane',
  'nav.language': 'Langue',
  'home.title': 'Outils en ligne gratuits : tests de matériel, jeux, QR codes',
  'home.description':
    'Des outils gratuits dans votre navigateur : test de clavier, de micro et de webcam, générateur de QR code, convertisseur d’images, sudoku, solitaire… Rien à installer, aucun envoi.',
  'home.h1': 'Des outils gratuits qui tournent dans votre navigateur',
  'home.intro':
    'Testez votre matériel, créez un QR code, convertissez une image ou faites une partie rapide. Tout se passe sur votre appareil : pas d’inscription, aucun envoi.',
  'home.soon': 'Bientôt',
  'tool.howto': 'Mode d’emploi',
  'tool.faq': 'Questions fréquentes',
  'tool.related': 'Outils proches',
  'tool.privacy': 'Fonctionne dans votre navigateur. Rien n’est envoyé.',
  'file.choose': 'Choisir un fichier',
  'file.chooseMany': 'Choisir des fichiers',
  'file.orDrop': 'ou déposez-le ici',
  'file.orDropMany': 'ou déposez-les ici',
  'file.dropNow': 'Lâchez pour ajouter',
  'file.wrongType': 'Ce type de fichier n’est pas pris en charge. Formats acceptés : {types}.',
  'file.someSkipped': 'Certains fichiers ont été ignorés car leur format n’est pas pris en charge. Formats acceptés : {types}.',
  'result.empty': 'Le résultat s’affichera ici.',
  'lang.suggest': 'Cette page existe aussi en français.',
  'lang.suggestOpen': 'Lire en français',
  'lang.dismiss': 'Fermer',
  'footer.privacy': 'Tous les outils fonctionnent sur votre appareil. Les fichiers que vous ouvrez ne sont jamais envoyés.',
  '404.title': 'Page introuvable',
  '404.text': 'Cette page n’existe pas ou a été déplacée.',
  '404.back': 'Voir tous les outils',
};

export const UI: Record<Locale, Record<UiKey, string>> = { en, fr };
