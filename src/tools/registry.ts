import type { Locale } from '~/i18n/config';

export type CategoryId = 'hardware' | 'gaming' | 'generators' | 'text' | 'images' | 'games';

export interface Category {
  id: CategoryId;
  name: Record<Locale, string>;
}

/** Ordre d'affichage sur l'accueil. */
export const CATEGORIES: Category[] = [
  { id: 'hardware', name: { en: 'Hardware tests', fr: 'Tests de matériel' } },
  { id: 'gaming', name: { en: 'Tests for gamers', fr: 'Tests pour joueurs' } },
  { id: 'generators', name: { en: 'Generators', fr: 'Générateurs' } },
  { id: 'text', name: { en: 'Typing and text', fr: 'Frappe et texte' } },
  { id: 'images', name: { en: 'Images', fr: 'Images' } },
  { id: 'games', name: { en: 'Games and music', fr: 'Jeux et musique' } },
];

export type SchemaType = 'WebApplication' | 'VideoGame';

export interface Tool {
  id: string;
  category: CategoryId;
  /** Nom de fichier d'icône lucide-static (sans .svg). */
  icon: string;
  /** Slug d'URL dans chaque langue. Provisoire tant que l'outil n'est pas « live » (fixé à l'étape mots-clés). */
  slug: Record<Locale, string>;
  /** Nom court (menus, cartes, fil d'Ariane). */
  name: Record<Locale, string>;
  /** Une phrase pour les cartes de l'accueil et les liens « outils proches ». */
  summary: Record<Locale, string>;
  /** Exactement 3 outils proches (ids). */
  related: [string, string, string];
  schemaType: SchemaType;
  /** Autorisations demandées par l'outil (JSON-LD `permissions`), ex. « microphone ». */
  permissions?: string;
  /** Seuls les outils « live » ont une page générée. */
  status: 'live' | 'planned';
}

export const TOOLS: Tool[] = [
  // 1. Tests de matériel
  {
    id: 'keyboard-test', category: 'hardware', icon: 'keyboard', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'keyboard-test', fr: 'test-clavier' },
    name: { en: 'Keyboard test', fr: 'Test de clavier' },
    summary: { en: 'Press every key and see which ones respond.', fr: 'Appuyez sur chaque touche et voyez lesquelles répondent.' },
    related: ['typing-test', 'gamepad-test', 'cps-test'],
  },
  {
    id: 'mic-test', category: 'hardware', icon: 'mic', schemaType: 'WebApplication', status: 'live', permissions: 'microphone',
    slug: { en: 'mic-test', fr: 'test-micro' },
    name: { en: 'Microphone test', fr: 'Test de micro' },
    summary: { en: 'Check that your mic picks up sound, and hear it back.', fr: 'Vérifiez que votre micro capte le son, puis réécoutez-vous.' },
    related: ['webcam-test', 'keyboard-test', 'virtual-piano'],
  },
  {
    id: 'webcam-test', category: 'hardware', icon: 'webcam', schemaType: 'WebApplication', status: 'live', permissions: 'camera',
    slug: { en: 'webcam-test', fr: 'test-webcam' },
    name: { en: 'Webcam test', fr: 'Test de webcam' },
    summary: { en: 'See your camera image, resolution and frame rate.', fr: 'Voyez l’image de votre caméra, sa résolution et sa fluidité.' },
    related: ['mic-test', 'dead-pixel-test', 'qr-code-generator'],
  },
  {
    id: 'dead-pixel-test', category: 'hardware', icon: 'monitor', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'dead-pixel-test', fr: 'test-pixels-morts' },
    name: { en: 'Dead pixel test', fr: 'Test de pixels morts' },
    summary: { en: 'Fill your screen with solid colors to spot stuck pixels.', fr: 'Affichez des couleurs unies pour repérer les pixels morts.' },
    related: ['webcam-test', 'keyboard-test', 'gamepad-test'],
  },
  {
    id: 'gamepad-test', category: 'hardware', icon: 'gamepad-2', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'gamepad-test', fr: 'test-manette' },
    name: { en: 'Gamepad test', fr: 'Test de manette' },
    summary: { en: 'Check buttons, triggers, sticks and drift on any controller.', fr: 'Testez boutons, gâchettes, joysticks et dérive de votre manette.' },
    related: ['keyboard-test', 'reaction-time-test', 'cps-test'],
  },
  // 2. Tests pour joueurs
  {
    id: 'cps-test', category: 'gaming', icon: 'mouse-pointer-click', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'cps-test', fr: 'test-cps' },
    name: { en: 'Clicks per second test', fr: 'Test de clics par seconde' },
    summary: { en: 'Count how many times you can click in a set time.', fr: 'Comptez combien de clics vous faites en un temps donné.' },
    related: ['reaction-time-test', 'aim-trainer', 'keyboard-test'],
  },
  {
    id: 'reaction-time-test', category: 'gaming', icon: 'timer', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'reaction-time-test', fr: 'test-temps-de-reaction' },
    name: { en: 'Reaction time test', fr: 'Test de temps de réaction' },
    summary: { en: 'Click as soon as the screen changes color, in milliseconds.', fr: 'Cliquez dès que l’écran change de couleur, mesuré en millisecondes.' },
    related: ['cps-test', 'aim-trainer', 'typing-test'],
  },
  {
    id: 'aim-trainer', category: 'gaming', icon: 'crosshair', schemaType: 'VideoGame', status: 'planned',
    slug: { en: 'aim-trainer', fr: 'entrainement-visee' },
    name: { en: 'Aim trainer', fr: 'Entraînement à la visée' },
    summary: { en: 'Hit targets fast to train your mouse accuracy.', fr: 'Touchez des cibles au plus vite pour gagner en précision.' },
    related: ['cps-test', 'reaction-time-test', 'gamepad-test'],
  },
  // 3. QR codes
  {
    id: 'qr-code-generator', category: 'generators', icon: 'qr-code', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'qr-code-generator', fr: 'generateur-qr-code' },
    name: { en: 'QR code generator', fr: 'Générateur de QR code' },
    summary: { en: 'Free QR codes that never expire, for links, Wi-Fi and more.', fr: 'Des QR codes gratuits qui n’expirent jamais  liens, Wi-Fi et plus.' },
    related: ['image-resizer', 'fancy-text-generator', 'image-converter'],
  },
  // 4. Roue
  {
    id: 'wheel-spinner', category: 'generators', icon: 'ferris-wheel', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'wheel-spinner', fr: 'roue-aleatoire' },
    name: { en: 'Wheel spinner', fr: 'Roue aléatoire' },
    summary: { en: 'Enter names and spin the wheel to pick one at random.', fr: 'Entrez des noms et faites tourner la roue pour en tirer un.' },
    related: ['qr-code-generator', 'word-search', 'reaction-time-test'],
  },
  // 5. Vitesse de frappe
  {
    id: 'typing-test', category: 'text', icon: 'keyboard', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'typing-test', fr: 'test-vitesse-frappe' },
    name: { en: 'Typing speed test', fr: 'Test de vitesse de frappe' },
    summary: { en: 'Measure your words per minute on any keyboard layout.', fr: 'Mesurez vos mots par minute, en AZERTY, QWERTY ou QWERTZ.' },
    related: ['keyboard-test', 'word-counter', 'reaction-time-test'],
  },
  // 6. Sudoku
  {
    id: 'sudoku', category: 'games', icon: 'grid-3x3', schemaType: 'VideoGame', status: 'live',
    slug: { en: 'sudoku', fr: 'sudoku' },
    name: { en: 'Sudoku', fr: 'Sudoku' },
    summary: { en: 'Four levels and a new daily puzzle.', fr: 'Quatre niveaux et une nouvelle grille chaque jour.' },
    related: ['word-search', 'game-2048', 'mahjong-solitaire'],
  },
  // 7. Mots mêlés
  {
    id: 'word-search', category: 'games', icon: 'search', schemaType: 'VideoGame', status: 'planned',
    slug: { en: 'word-search', fr: 'mots-meles' },
    name: { en: 'Word search', fr: 'Mots mêlés' },
    summary: { en: 'Themed puzzles to play online or print.', fr: 'Des grilles par thème, à jouer en ligne ou à imprimer.' },
    related: ['sudoku', 'typing-test', 'game-2048'],
  },
  // 8. Convertisseur d'images
  {
    id: 'image-converter', category: 'images', icon: 'image', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'image-converter', fr: 'convertisseur-image' },
    name: { en: 'Image converter', fr: 'Convertisseur d’images' },
    summary: { en: 'Turn HEIC, WebP and AVIF into JPG or PNG, without uploading.', fr: 'Convertissez HEIC, WebP et AVIF en JPG ou PNG, sans envoi.' },
    related: ['image-resizer', 'qr-code-generator', 'webcam-test'],
  },
  // 9. Redimensionnement
  {
    id: 'image-resizer', category: 'images', icon: 'crop', schemaType: 'WebApplication', status: 'live',
    slug: { en: 'social-media-image-resizer', fr: 'redimensionner-image-reseaux-sociaux' },
    name: { en: 'Social media image resizer', fr: 'Redimensionner une image pour les réseaux' },
    summary: { en: 'Crop an image to the exact size each network expects.', fr: 'Recadrez une image au format exact de chaque réseau social.' },
    related: ['image-converter', 'word-counter', 'fancy-text-generator'],
  },
  // 10. Compteur de mots
  {
    id: 'word-counter', category: 'text', icon: 'text', schemaType: 'WebApplication', status: 'planned',
    slug: { en: 'word-counter', fr: 'compteur-de-mots' },
    name: { en: 'Word and character counter', fr: 'Compteur de mots et de caractères' },
    summary: { en: 'Count words and characters against each network’s limit.', fr: 'Comptez mots et caractères face aux limites de chaque réseau.' },
    related: ['fancy-text-generator', 'typing-test', 'image-resizer'],
  },
  // 11. Polices stylées
  {
    id: 'fancy-text-generator', category: 'generators', icon: 'sparkles', schemaType: 'WebApplication', status: 'planned',
    slug: { en: 'fancy-text-generator', fr: 'generateur-police-stylee' },
    name: { en: 'Fancy text generator', fr: 'Générateur de police stylée' },
    summary: { en: 'Copy-and-paste text styles for your bio and posts.', fr: 'Des styles de texte à copier-coller dans votre bio et vos posts.' },
    related: ['word-counter', 'image-resizer', 'qr-code-generator'],
  },
  // 12. Piano
  {
    id: 'virtual-piano', category: 'games', icon: 'piano', schemaType: 'WebApplication', status: 'planned',
    slug: { en: 'virtual-piano', fr: 'piano-virtuel' },
    name: { en: 'Virtual piano', fr: 'Piano virtuel' },
    summary: { en: 'Play with your mouse, touch screen or computer keyboard.', fr: 'Jouez à la souris, au doigt ou avec le clavier de l’ordinateur.' },
    related: ['mic-test', 'keyboard-test', 'game-2048'],
  },
  // 13. 2048
  {
    id: 'game-2048', category: 'games', icon: 'layout-grid', schemaType: 'VideoGame', status: 'planned',
    slug: { en: '2048', fr: '2048' },
    name: { en: '2048', fr: '2048' },
    summary: { en: 'Slide and merge tiles to reach 2048.', fr: 'Faites glisser et fusionnez les tuiles jusqu’à 2048.' },
    related: ['sudoku', 'mahjong-solitaire', 'spider-solitaire'],
  },
  // 14. Mahjong
  {
    id: 'mahjong-solitaire', category: 'games', icon: 'layers', schemaType: 'VideoGame', status: 'planned',
    slug: { en: 'mahjong-solitaire', fr: 'mahjong-solitaire' },
    name: { en: 'Mahjong solitaire', fr: 'Mahjong solitaire' },
    summary: { en: 'Match free pairs of tiles to clear the board.', fr: 'Associez les paires de tuiles libres pour vider le plateau.' },
    related: ['spider-solitaire', 'freecell', 'sudoku'],
  },
  // 15. Solitaires
  {
    id: 'spider-solitaire', category: 'games', icon: 'spade', schemaType: 'VideoGame', status: 'planned',
    slug: { en: 'spider-solitaire', fr: 'spider-solitaire' },
    name: { en: 'Spider solitaire', fr: 'Spider solitaire' },
    summary: { en: 'One, two or four suits. Build runs from King to Ace.', fr: 'Une, deux ou quatre couleurs. Rangez les cartes du Roi à l’As.' },
    related: ['freecell', 'mahjong-solitaire', 'game-2048'],
  },
  {
    id: 'freecell', category: 'games', icon: 'spade', schemaType: 'VideoGame', status: 'planned',
    slug: { en: 'freecell', fr: 'freecell' },
    name: { en: 'FreeCell', fr: 'FreeCell' },
    summary: { en: 'Almost every deal can be won. Use the four free cells well.', fr: 'Presque toutes les donnes se gagnent  utilisez bien les 4 cases libres.' },
    related: ['spider-solitaire', 'mahjong-solitaire', 'sudoku'],
  },
];

const byId = new Map(TOOLS.map((t) => [t.id, t]));

export function getTool(id: string): Tool {
  const tool = byId.get(id);
  if (!tool) throw new Error(`Outil inconnu : ${id}`);
  return tool;
}

export function getLiveTools(): Tool[] {
  return TOOLS.filter((t) => t.status === 'live');
}

export function getToolBySlug(locale: Locale, slug: string): Tool | undefined {
  return TOOLS.find((t) => t.slug[locale] === slug);
}

/** Catégories voisines, pour remplacer un outil proche pas encore en ligne. */
const NEAR_CATEGORIES: Record<CategoryId, CategoryId[]> = {
  hardware: ['gaming'],
  gaming: ['hardware', 'games'],
  generators: ['text', 'images'],
  text: ['gaming', 'generators'],
  images: ['generators', 'text'],
  games: ['gaming', 'text'],
};

/**
 * Les 3 outils proches affichés (et liés) sur la page d'un outil. Un outil proche pas encore en ligne est remplacé,
 * jusqu'à sa sortie, par un outil en ligne pris dans cet ordre : même catégorie que la page, catégories voisines,
 * catégorie de l'outil prévu, outils proches de l'outil prévu, puis n'importe lequel.
 */
export function getRelatedTools(tool: Tool, tools: readonly Tool[] = TOOLS): Tool[] {
  const find = (id: string) => tools.find((t) => t.id === id)!;
  const live = tools.filter((t) => t.status === 'live');
  const chosen: Tool[] = tool.related.map(find).filter((t) => t.status === 'live');
  const free = (t: Tool) => t.id !== tool.id && !chosen.includes(t);
  for (const planned of tool.related.map(find).filter((t) => t.status !== 'live')) {
    const candidates = [
      ...live.filter((t) => t.category === tool.category),
      ...NEAR_CATEGORIES[tool.category].flatMap((c) => live.filter((t) => t.category === c)),
      ...live.filter((t) => t.category === planned.category),
      ...planned.related.map(find).filter((t) => t.status === 'live'),
      ...live,
    ];
    const pick = candidates.find(free);
    if (pick) chosen.push(pick);
  }
  return chosen;
}
