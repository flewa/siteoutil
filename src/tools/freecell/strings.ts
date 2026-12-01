import type { Locale } from '~/i18n/config';

const en = {
  tableLabel: 'FreeCell table',
  dealLabel: 'Game number',
  dealHint: 'From 1 to 1,000,000, the same deals as Windows FreeCell.',
  dealError: 'Enter a whole number from 1 to 1,000,000.',
  play: 'Play this game',
  newGame: 'New game',
  restart: 'Restart',
  undo: 'Undo',
  'moves.one': '{n} move',
  'moves.other': '{n} moves',
  timer: 'Time',
  cell: 'Free cell {n}',
  foundation: 'Foundation {suit}',
  column: 'Column {n}',
  'suit.clubs': 'clubs',
  'suit.diamonds': 'diamonds',
  'suit.hearts': 'hearts',
  'suit.spades': 'spades',
  title: 'Game #{deal}',
  won: 'You won game #{deal} in {moves} moves and {time}!',
  help: 'Drag a card, or tap it and then tap where it goes. Double-tap sends a card to its best place. Keyboard: Tab to the table, left and right arrows to choose a pile, up and down to take more cards, Enter to pick up and to put down, Escape to cancel.',
};

export type FreeCellKey = keyof typeof en;

const fr: Record<FreeCellKey, string> = {
  tableLabel: 'Table de FreeCell',
  dealLabel: 'Numéro de donne',
  dealHint: 'De 1 à 1 000 000, les mêmes donnes que le FreeCell de Windows.',
  dealError: 'Entrez un nombre entier de 1 à 1 000 000.',
  play: 'Jouer cette donne',
  newGame: 'Nouvelle partie',
  restart: 'Recommencer',
  undo: 'Annuler',
  'moves.one': '{n} coup',
  'moves.other': '{n} coups',
  timer: 'Temps',
  cell: 'Case libre {n}',
  foundation: 'Fondation {suit}',
  column: 'Colonne {n}',
  'suit.clubs': 'trèfle',
  'suit.diamonds': 'carreau',
  'suit.hearts': 'cœur',
  'suit.spades': 'pique',
  title: 'Donne n° {deal}',
  won: 'Donne n° {deal} gagnée en {moves} coups et {time} !',
  help: 'Faites glisser une carte, ou touchez-la puis touchez sa destination. Un double toucher envoie une carte à sa meilleure place. Au clavier : Tab jusqu’à la table, flèches gauche et droite pour choisir une pile, haut et bas pour prendre plus de cartes, Entrée pour prendre et pour poser, Échap pour annuler.',
};

export const FREECELL_STRINGS: Record<Locale, Record<FreeCellKey, string>> = { en, fr };
