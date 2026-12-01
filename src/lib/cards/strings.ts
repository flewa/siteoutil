import type { Locale } from '~/i18n/config';
import type { TableText } from './table';

/** Textes de la table de solitaire, communs à FreeCell et Spider. */
export const TABLE_TEXT: Record<Locale, TableText> = {
  en: {
    card: '{n} card',
    cards: '{n} cards',
    empty: 'empty',
    faceDown: '{n} face down',
    holding: 'Holding {card}{more}. Choose a pile, then press Enter.',
    more: ' and {n} more',
    placed: 'Placed on {pile}.',
    cannot: 'Can’t put {card} on {pile}.',
    released: 'Put back.',
  },
  fr: {
    card: '{n} carte',
    cards: '{n} cartes',
    empty: 'vide',
    faceDown: '{n} faces cachées',
    holding: 'Vous tenez {card}{more}. Choisissez une pile puis appuyez sur Entrée.',
    more: ' et {n} de plus',
    placed: 'Posé sur {pile}.',
    cannot: 'Impossible de poser {card} sur {pile}.',
    released: 'Reposé.',
  },
};
