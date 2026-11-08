const TRACK_RE = /^track_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

/**
 * Deep-link `/start track_<public_tracking_token>` → UUID токена или null.
 */
export function parseTrackPayload(payload: string | undefined): string | null {
  if (!payload) return null;
  const trimmed = payload.trim();
  const match = TRACK_RE.exec(trimmed);
  return match?.[1]?.toLowerCase() ?? null;
}
