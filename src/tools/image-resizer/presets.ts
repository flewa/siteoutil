/**
 * Formats d'image des réseaux sociaux, vérifiés le 28/11/2026 (sources et notes : docs/specs/social-image-sizes.md).
 * À revérifier chaque trimestre.
 */

export type NetworkId = 'instagram' | 'facebook' | 'x' | 'linkedin' | 'youtube' | 'tiktok' | 'pinterest' | 'threads' | 'whatsapp';

/** Repères dessinés sur l'aperçu (jamais dans le fichier), en pixels de sortie. */
export type Guide =
  | { kind: 'circle' }
  /** Bandes du haut et du bas recouvertes par l'interface de l'appli (approximatif). */
  | { kind: 'bands'; top: number; bottom: number }
  /** Rectangle encore visible sur tous les appareils (`all`) ou sur téléphone (`phones`). */
  | { kind: 'safe'; x: number; y: number; w: number; h: number; scope: 'all' | 'phones' };

export interface Preset {
  id: string;
  network: NetworkId;
  w: number;
  h: number;
  /** Partie du nom de fichier téléchargé, ex. « instagram-portrait ». */
  file: string;
  guide?: Guide;
  /** Poids maximal accepté par le réseau, en octets (arrondi par défaut : 2 Mo = 2 000 000). */
  maxBytes?: number;
  /** Conseil écrit quand un coin est masqué par la photo de profil ou le logo. */
  tip?: boolean;
}

export const NETWORK_NAMES: Record<NetworkId, string> = {
  instagram: 'Instagram',
  facebook: 'Facebook',
  x: 'X (Twitter)',
  linkedin: 'LinkedIn',
  youtube: 'YouTube',
  tiktok: 'TikTok',
  pinterest: 'Pinterest',
  threads: 'Threads',
  whatsapp: 'WhatsApp',
};

const STORY_BANDS: Guide = { kind: 'bands', top: 250, bottom: 340 };
const CIRCLE: Guide = { kind: 'circle' };
const MB = 1_000_000;

export const PRESETS: Preset[] = [
  { id: 'ig-portrait', network: 'instagram', w: 1080, h: 1350, file: 'instagram-portrait' },
  { id: 'ig-square', network: 'instagram', w: 1080, h: 1080, file: 'instagram-square' },
  { id: 'ig-tall', network: 'instagram', w: 1080, h: 1440, file: 'instagram-3x4' },
  { id: 'ig-story', network: 'instagram', w: 1080, h: 1920, file: 'instagram-story', guide: STORY_BANDS },
  { id: 'ig-profile', network: 'instagram', w: 320, h: 320, file: 'instagram-profile', guide: CIRCLE },

  { id: 'fb-post', network: 'facebook', w: 1080, h: 1350, file: 'facebook-post' },
  { id: 'fb-link', network: 'facebook', w: 1200, h: 630, file: 'facebook-link' },
  // Sur téléphone, la couverture est affichée en 640 × 360 : seule la partie centrale (560 px de large) reste visible.
  { id: 'fb-cover', network: 'facebook', w: 851, h: 315, file: 'facebook-cover', guide: { kind: 'safe', x: 145.5, y: 0, w: 560, h: 315, scope: 'phones' } },
  { id: 'fb-profile', network: 'facebook', w: 320, h: 320, file: 'facebook-profile', guide: CIRCLE },
  { id: 'fb-story', network: 'facebook', w: 1080, h: 1920, file: 'facebook-story', guide: STORY_BANDS },

  { id: 'x-post', network: 'x', w: 1200, h: 675, file: 'x-post' },
  { id: 'x-header', network: 'x', w: 1500, h: 500, file: 'x-header', tip: true },
  { id: 'x-profile', network: 'x', w: 400, h: 400, file: 'x-profile', guide: CIRCLE, maxBytes: 2 * MB },

  { id: 'li-post', network: 'linkedin', w: 1200, h: 627, file: 'linkedin-post' },
  { id: 'li-banner', network: 'linkedin', w: 1584, h: 396, file: 'linkedin-banner', maxBytes: 8 * MB, tip: true },
  { id: 'li-company', network: 'linkedin', w: 1512, h: 256, file: 'linkedin-company-cover', maxBytes: 3 * MB, tip: true },
  { id: 'li-profile', network: 'linkedin', w: 400, h: 400, file: 'linkedin-profile', guide: CIRCLE },

  { id: 'yt-thumb', network: 'youtube', w: 1280, h: 720, file: 'youtube-thumbnail', maxBytes: 2 * MB },
  { id: 'yt-banner', network: 'youtube', w: 2560, h: 1440, file: 'youtube-banner', maxBytes: 6 * MB, guide: { kind: 'safe', x: 507, y: 508.5, w: 1546, h: 423, scope: 'all' } },
  { id: 'yt-profile', network: 'youtube', w: 800, h: 800, file: 'youtube-profile', guide: CIRCLE },

  { id: 'tt-video', network: 'tiktok', w: 1080, h: 1920, file: 'tiktok', guide: STORY_BANDS },
  { id: 'tt-profile', network: 'tiktok', w: 400, h: 400, file: 'tiktok-profile', guide: CIRCLE },

  { id: 'pin', network: 'pinterest', w: 1000, h: 1500, file: 'pinterest-pin' },

  { id: 'th-post', network: 'threads', w: 1080, h: 1350, file: 'threads-post' },

  { id: 'wa-profile', network: 'whatsapp', w: 500, h: 500, file: 'whatsapp-profile', guide: CIRCLE },
];

export const NETWORKS: NetworkId[] = [...new Set(PRESETS.map((p) => p.network))];

export const DEFAULT_PRESET = 'ig-portrait';

/** Identifiant du format « taille personnalisée » (absent de PRESETS). */
export const CUSTOM = 'custom';

export function presetById(id: string): Preset | undefined {
  return PRESETS.find((p) => p.id === id);
}

export function presetsOf(network: NetworkId): Preset[] {
  return PRESETS.filter((p) => p.network === network);
}
