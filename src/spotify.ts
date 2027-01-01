export function spotifyTrackUrl(id: string): string | undefined {
  if (!id || id === '.' || id === '..') return;

  try {
    return `https://open.spotify.com/track/${encodeURIComponent(id)}`;
  } catch {
    return undefined;
  }
}
