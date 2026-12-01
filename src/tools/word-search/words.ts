/**
 * Listes de mots par thème, écrites pour chaque langue (pas traduites mot à mot : un mot courant dans une langue
 * ne l'est pas forcément dans l'autre). Orthographe normale ici ; la grille les écrit sans accents ni tirets.
 * Contraintes vérifiées par les tests : 3 à 13 lettres, pas de palindrome, pas de doublon, au moins 22 mots par thème.
 */
import type { Locale } from '~/i18n/config';

export const THEMES = [
  'animals',
  'fruits',
  'countries',
  'sports',
  'space',
  'sea',
  'christmas',
  'jobs',
  'school',
  'nature',
  'transport',
  'music',
] as const;
export type Theme = (typeof THEMES)[number];

export const WORDS: Record<Locale, Record<Theme, readonly string[]>> = {
  en: {
    animals: ['elephant', 'giraffe', 'tiger', 'lion', 'zebra', 'monkey', 'kangaroo', 'penguin', 'dolphin', 'rabbit', 'squirrel', 'crocodile', 'hippo', 'leopard', 'parrot', 'owl', 'wolf', 'fox', 'bear', 'camel', 'turtle', 'hedgehog', 'butterfly', 'octopus', 'hamster', 'panda', 'gorilla', 'flamingo'],
    fruits: ['apple', 'banana', 'cherry', 'grape', 'lemon', 'mango', 'orange', 'peach', 'pear', 'pineapple', 'plum', 'strawberry', 'watermelon', 'kiwi', 'apricot', 'carrot', 'potato', 'tomato', 'onion', 'pepper', 'cucumber', 'pumpkin', 'spinach', 'broccoli', 'cabbage', 'lettuce'],
    countries: ['France', 'Spain', 'Italy', 'Germany', 'Portugal', 'Canada', 'Mexico', 'Brazil', 'Argentina', 'Chile', 'Peru', 'Japan', 'China', 'India', 'Egypt', 'Morocco', 'Kenya', 'Norway', 'Sweden', 'Ireland', 'Greece', 'Turkey', 'Australia', 'Vietnam', 'Poland', 'Belgium'],
    sports: ['football', 'tennis', 'rugby', 'golf', 'hockey', 'baseball', 'basketball', 'volleyball', 'cycling', 'swimming', 'rowing', 'skiing', 'surfing', 'boxing', 'judo', 'karate', 'fencing', 'archery', 'climbing', 'sailing', 'running', 'badminton', 'cricket', 'handball', 'skating'],
    space: ['planet', 'star', 'comet', 'galaxy', 'orbit', 'rocket', 'astronaut', 'meteor', 'nebula', 'moon', 'Mars', 'Venus', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Mercury', 'eclipse', 'telescope', 'asteroid', 'satellite', 'gravity', 'universe', 'crater', 'cosmos'],
    sea: ['ocean', 'wave', 'shark', 'whale', 'coral', 'seaweed', 'jellyfish', 'starfish', 'crab', 'lobster', 'shrimp', 'oyster', 'seahorse', 'seal', 'tide', 'reef', 'anchor', 'lighthouse', 'sailboat', 'harbor', 'beach', 'shell', 'island', 'diver', 'squid', 'otter'],
    christmas: ['Santa', 'reindeer', 'sleigh', 'present', 'gift', 'stocking', 'candle', 'snowman', 'snowflake', 'carol', 'angel', 'bells', 'tinsel', 'wreath', 'holly', 'mistletoe', 'chimney', 'cookies', 'gingerbread', 'ornament', 'elf', 'star', 'ribbon', 'turkey', 'fireplace', 'chocolate'],
    jobs: ['doctor', 'nurse', 'teacher', 'baker', 'farmer', 'pilot', 'chef', 'dentist', 'lawyer', 'painter', 'plumber', 'architect', 'engineer', 'firefighter', 'mechanic', 'scientist', 'carpenter', 'journalist', 'actor', 'singer', 'butcher', 'gardener', 'driver', 'waiter', 'librarian', 'vet'],
    school: ['pencil', 'eraser', 'ruler', 'notebook', 'backpack', 'teacher', 'classroom', 'library', 'lesson', 'homework', 'scissors', 'chalk', 'desk', 'chair', 'history', 'science', 'geography', 'music', 'exam', 'glue', 'crayon', 'marker', 'calculator', 'dictionary', 'alphabet', 'timetable', 'playground'],
    nature: ['rain', 'snow', 'wind', 'cloud', 'storm', 'thunder', 'lightning', 'rainbow', 'sunshine', 'fog', 'hail', 'frost', 'forest', 'river', 'mountain', 'valley', 'meadow', 'desert', 'volcano', 'waterfall', 'lake', 'flower', 'tree', 'leaf', 'breeze', 'tornado'],
    transport: ['car', 'bus', 'train', 'plane', 'bicycle', 'motorbike', 'scooter', 'truck', 'tram', 'subway', 'ferry', 'boat', 'ship', 'helicopter', 'taxi', 'tractor', 'canoe', 'yacht', 'submarine', 'ambulance', 'van', 'skateboard', 'rocket', 'balloon', 'glider', 'hovercraft'],
    music: ['piano', 'guitar', 'violin', 'cello', 'flute', 'drums', 'trumpet', 'saxophone', 'clarinet', 'harp', 'banjo', 'ukulele', 'accordion', 'trombone', 'oboe', 'tuba', 'melody', 'rhythm', 'chord', 'tempo', 'concert', 'orchestra', 'choir', 'song', 'note', 'bass'],
  },
  fr: {
    animals: ['éléphant', 'girafe', 'tigre', 'lion', 'zèbre', 'singe', 'kangourou', 'pingouin', 'dauphin', 'lapin', 'écureuil', 'crocodile', 'hippopotame', 'léopard', 'perroquet', 'hibou', 'loup', 'renard', 'ours', 'chameau', 'tortue', 'hérisson', 'papillon', 'pieuvre', 'hamster', 'panda', 'gorille', 'flamant', 'chouette'],
    fruits: ['pomme', 'banane', 'cerise', 'raisin', 'citron', 'mangue', 'orange', 'pêche', 'poire', 'ananas', 'prune', 'fraise', 'pastèque', 'kiwi', 'abricot', 'carotte', 'tomate', 'oignon', 'poivron', 'concombre', 'citrouille', 'épinard', 'brocoli', 'chou', 'salade', 'navet', 'radis', 'poireau', 'framboise'],
    countries: ['France', 'Espagne', 'Italie', 'Allemagne', 'Portugal', 'Canada', 'Mexique', 'Brésil', 'Argentine', 'Chili', 'Pérou', 'Japon', 'Chine', 'Inde', 'Égypte', 'Maroc', 'Kenya', 'Norvège', 'Suède', 'Irlande', 'Grèce', 'Turquie', 'Australie', 'Vietnam', 'Pologne', 'Belgique', 'Suisse', 'Sénégal'],
    sports: ['football', 'tennis', 'rugby', 'golf', 'hockey', 'basket', 'volley', 'handball', 'cyclisme', 'natation', 'aviron', 'ski', 'surf', 'boxe', 'judo', 'karaté', 'escrime', 'escalade', 'voile', 'course', 'badminton', 'patinage', 'équitation', 'gymnastique', 'marathon'],
    space: ['planète', 'étoile', 'comète', 'galaxie', 'orbite', 'fusée', 'astronaute', 'météorite', 'nébuleuse', 'lune', 'soleil', 'Mars', 'Vénus', 'Jupiter', 'Saturne', 'Uranus', 'Neptune', 'Mercure', 'éclipse', 'télescope', 'astéroïde', 'satellite', 'gravité', 'univers', 'cratère', 'cosmos'],
    sea: ['océan', 'vague', 'requin', 'baleine', 'corail', 'algue', 'méduse', 'crabe', 'homard', 'crevette', 'huître', 'hippocampe', 'phoque', 'marée', 'récif', 'ancre', 'phare', 'voilier', 'port', 'plage', 'coquillage', 'île', 'plongeur', 'calmar', 'loutre', 'mouette'],
    christmas: ['sapin', 'renne', 'traîneau', 'cadeau', 'chaussette', 'bougie', 'flocon', 'ange', 'cloche', 'guirlande', 'couronne', 'houx', 'gui', 'cheminée', 'biscuit', 'boule', 'étoile', 'ruban', 'dinde', 'bûche', 'lutin', 'crèche', 'neige', 'réveillon', 'marron', 'chocolat'],
    jobs: ['médecin', 'infirmier', 'professeur', 'boulanger', 'agriculteur', 'pilote', 'cuisinier', 'dentiste', 'avocat', 'peintre', 'plombier', 'architecte', 'ingénieur', 'pompier', 'mécanicien', 'chercheur', 'menuisier', 'journaliste', 'acteur', 'chanteur', 'boucher', 'jardinier', 'chauffeur', 'serveur', 'libraire', 'vétérinaire', 'facteur', 'coiffeur'],
    school: ['crayon', 'gomme', 'règle', 'cahier', 'cartable', 'trousse', 'classe', 'bibliothèque', 'leçon', 'devoirs', 'ciseaux', 'craie', 'bureau', 'chaise', 'histoire', 'sciences', 'géographie', 'musique', 'récréation', 'colle', 'feutre', 'calculatrice', 'dictionnaire', 'alphabet', 'tableau', 'dictée', 'maîtresse'],
    nature: ['pluie', 'neige', 'vent', 'nuage', 'orage', 'tonnerre', 'éclair', 'soleil', 'brouillard', 'grêle', 'givre', 'forêt', 'rivière', 'montagne', 'vallée', 'prairie', 'désert', 'volcan', 'cascade', 'lac', 'fleur', 'arbre', 'feuille', 'brise', 'tornade', 'tempête'],
    transport: ['voiture', 'bus', 'train', 'avion', 'vélo', 'moto', 'trottinette', 'camion', 'tramway', 'métro', 'ferry', 'bateau', 'navire', 'hélicoptère', 'taxi', 'tracteur', 'canoë', 'yacht', 'paquebot', 'ambulance', 'camionnette', 'fusée', 'montgolfière', 'planeur', 'téléphérique', 'caravane'],
    music: ['piano', 'guitare', 'violon', 'violoncelle', 'flûte', 'batterie', 'trompette', 'saxophone', 'clarinette', 'harpe', 'banjo', 'ukulélé', 'accordéon', 'trombone', 'hautbois', 'tuba', 'mélodie', 'rythme', 'accord', 'tempo', 'concert', 'orchestre', 'chorale', 'chanson', 'note', 'partition'],
  },
};

/**
 * Lettres de remplissage, dans la proportion approximative de chaque langue (sans accents) :
 * les cases vides ressemblent à du vrai texte, sans trop de W ou de K qui trahiraient les mots.
 */
export const FILL_LETTERS: Record<Locale, string> = {
  en: 'EEEEEEEEEEEETTTTTTTTTAAAAAAAAOOOOOOOIIIIIIINNNNNNNSSSSSSHHHHHHRRRRRRDDDDLLLLCCCUUUMMMWWFFGGYYPPBBVKJXQZ',
  fr: 'EEEEEEEEEEEEEEEAAAAAAAAIIIIIIISSSSSSSNNNNNNNRRRRRRRTTTTTTTOOOOOOLLLLLLUUUUUUDDDDCCCCMMMPPPGVVBBFFHQJXYZK',
};
