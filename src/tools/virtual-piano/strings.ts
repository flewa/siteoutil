import type { Locale } from '~/i18n/config';

const en = {
  pianoLabel: 'Piano keys',
  hint: 'Play with the mouse, your fingers or the computer keyboard (letters on the keys). Hold Space for the sustain pedal. On the keys: arrow keys to move, Enter to play.',
  octaveDown: 'Lower octave',
  octaveUp: 'Higher octave',
  range: '{from} to {to}',
  sustain: 'Sustain',
  labels: 'Labels',
  'labels.notes': 'Note names',
  'labels.keys': 'Keyboard letters',
  'labels.none': 'None',
  volume: 'Volume',
  song: 'Learn a song',
  'song.none': 'Free play',
  'song.twinkle': 'Twinkle, Twinkle, Little Star',
  'song.frereJacques': 'Frère Jacques (Are You Sleeping?)',
  'song.auClair': 'Au clair de la lune',
  'song.odeToJoy': 'Ode to Joy (Beethoven)',
  'song.happyBirthday': 'Happy Birthday',
  'song.jingleBells': 'Jingle Bells',
  next: 'Next note: {note}',
  progress: '{n} of {total}',
  songDone: 'Well done! You played all of {song}.',
  restart: 'Play it again',
  noAudio: 'This browser can’t play sound. Try a recent version of Chrome, Edge, Firefox or Safari.',
};

export type PianoKey = keyof typeof en;

const fr: Record<PianoKey, string> = {
  pianoLabel: 'Touches du piano',
  hint: 'Jouez à la souris, avec les doigts ou au clavier de l’ordinateur (lettres sur les touches). Maintenez Espace pour la pédale de sustain. Sur les touches : flèches pour vous déplacer, Entrée pour jouer.',
  octaveDown: 'Octave plus grave',
  octaveUp: 'Octave plus aiguë',
  range: 'de {from} à {to}',
  sustain: 'Pédale',
  labels: 'Étiquettes',
  'labels.notes': 'Noms des notes',
  'labels.keys': 'Lettres du clavier',
  'labels.none': 'Aucune',
  volume: 'Volume',
  song: 'Apprendre une chanson',
  'song.none': 'Jeu libre',
  'song.twinkle': 'Ah ! vous dirai-je, maman (Twinkle Twinkle)',
  'song.frereJacques': 'Frère Jacques',
  'song.auClair': 'Au clair de la lune',
  'song.odeToJoy': 'Hymne à la joie (Beethoven)',
  'song.happyBirthday': 'Joyeux anniversaire',
  'song.jingleBells': 'Vive le vent (Jingle Bells)',
  next: 'Note suivante : {note}',
  progress: '{n} sur {total}',
  songDone: 'Bravo ! Vous avez joué {song} en entier.',
  restart: 'Rejouer',
  noAudio: 'Ce navigateur ne sait pas produire de son. Essayez une version récente de Chrome, Edge, Firefox ou Safari.',
};

export const PIANO_STRINGS: Record<Locale, Record<PianoKey, string>> = { en, fr };
