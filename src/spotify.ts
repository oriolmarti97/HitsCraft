export function spotifyTrackUrl(id: string): string | undefined {
  if (!id) return;

  try {
    return `https://open.spotify.com/track/${encodeURIComponent(id)}`;
  } catch {
    return undefined;
  }
}
