import type { Locale } from '~/i18n/config';

const en = {
  entriesLabel: 'Entries, one per line',
  entriesHint: 'Type or paste names, options or numbers. Your list stays in this browser.',
  'count.one': '{n} entry',
  'count.other': '{n} entries',
  tooFew: 'Add at least 2 entries to spin the wheel.',
  spin: 'Spin the wheel',
  spinning: 'Spinning…',
  winner: 'Result',
  announceWinner: 'Result: {name}.',
  removeWinner: 'Remove from the list',
  removed: '“{name}” removed from the list.',
  autoRemove: 'Remove the result from the list after each spin',
  shuffle: 'Shuffle',
  sort: 'Sort A to Z',
  clear: 'Clear list',
  cleared: 'List cleared.',
  undo: 'Undo',
  restored: 'List restored.',
  history: 'Previous results',
  clearHistory: 'Clear results',
  wheelLabel: 'Wheel with {count}',
  wheelEmpty: 'Empty wheel',
  sample: 'Alex\nSam\nJordan\nTaylor\nMorgan\nCasey',
};

export type WheelKey = keyof typeof en;

const fr: Record<WheelKey, string> = {
  entriesLabel: 'Éléments, un par ligne',
  entriesHint: 'Tapez ou collez des prénoms, des choix ou des nombres. Votre liste reste dans ce navigateur.',
  'count.one': '{n} élément',
  'count.other': '{n} éléments',
  tooFew: 'Ajoutez au moins 2 éléments pour faire tourner la roue.',
  spin: 'Faire tourner la roue',
  spinning: 'La roue tourne…',
  winner: 'Résultat',
  announceWinner: 'Résultat : {name}.',
  removeWinner: 'Retirer de la liste',
  removed: '« {name} » retiré de la liste.',
  autoRemove: 'Retirer le résultat de la liste après chaque tirage',
  shuffle: 'Mélanger',
  sort: 'Trier de A à Z',
  clear: 'Vider la liste',
  cleared: 'Liste vidée.',
  undo: 'Annuler',
  restored: 'Liste rétablie.',
  history: 'Résultats précédents',
  clearHistory: 'Effacer les résultats',
  wheelLabel: 'Roue de {count}',
  wheelEmpty: 'Roue vide',
  sample: 'Camille\nSacha\nDominique\nAlix\nMaxime\nClaude',
};

export const WHEEL_STRINGS: Record<Locale, Record<WheelKey, string>> = { en, fr };
