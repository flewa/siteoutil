/**
 * Limites de texte des réseaux, vérifiées le 01/12/2026 (sources et notes : docs/specs/text-limits.md).
 * À revérifier chaque trimestre.
 */

export type LimitKind =
  /** Caractères visibles (graphèmes). */
  | 'text'
  /** Comptage pondéré de X : liens = 23, emoji et CJK = 2. */
  | 'x'
  /** Nombre de hashtags. */
  | 'hashtags'
  /** SMS : 160 caractères GSM ou 70 en Unicode, puis découpage. */
  | 'sms';

export interface Limit {
  id: string;
  network: string;
  max: number;
  kind: LimitKind;
  /** Repère d'affichage (coupé en pixels) plutôt que limite stricte. */
  approx?: boolean;
}

export const LIMITS: Limit[] = [
  { id: 'x-post', network: 'X', max: 280, kind: 'x' },
  { id: 'x-bio', network: 'X', max: 160, kind: 'text' },
  { id: 'bluesky-post', network: 'Bluesky', max: 300, kind: 'text' },
  { id: 'threads-post', network: 'Threads', max: 500, kind: 'text' },
  { id: 'mastodon-post', network: 'Mastodon', max: 500, kind: 'text' },
  { id: 'instagram-caption', network: 'Instagram', max: 2200, kind: 'text' },
  { id: 'instagram-hashtags', network: 'Instagram', max: 5, kind: 'hashtags' },
  { id: 'instagram-bio', network: 'Instagram', max: 150, kind: 'text' },
  { id: 'tiktok-caption', network: 'TikTok', max: 4000, kind: 'text' },
  { id: 'tiktok-bio', network: 'TikTok', max: 80, kind: 'text' },
  { id: 'linkedin-post', network: 'LinkedIn', max: 3000, kind: 'text' },
  { id: 'linkedin-headline', network: 'LinkedIn', max: 220, kind: 'text' },
  { id: 'linkedin-about', network: 'LinkedIn', max: 2600, kind: 'text' },
  { id: 'youtube-title', network: 'YouTube', max: 100, kind: 'text' },
  { id: 'youtube-description', network: 'YouTube', max: 5000, kind: 'text' },
  { id: 'pinterest-title', network: 'Pinterest', max: 100, kind: 'text' },
  { id: 'pinterest-description', network: 'Pinterest', max: 500, kind: 'text' },
  { id: 'google-title', network: 'Google', max: 60, kind: 'text', approx: true },
  { id: 'google-description', network: 'Google', max: 160, kind: 'text', approx: true },
  { id: 'sms', network: 'SMS', max: 160, kind: 'sms' },
];
