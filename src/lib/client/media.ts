/** Erreurs de getUserMedia, communes aux tests de micro et de webcam. */
export type MediaError = 'denied' | 'nodevice' | 'busy' | 'unknown';

/** Traduit l'erreur de getUserMedia en cas que l'on sait expliquer à l'utilisateur. */
export function mediaErrorKind(error: unknown): MediaError {
  const name = (error as { name?: string } | null)?.name ?? '';
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied';
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'nodevice';
  if (name === 'NotReadableError' || name === 'TrackStartError' || name === 'AbortError') return 'busy';
  return 'unknown';
}
