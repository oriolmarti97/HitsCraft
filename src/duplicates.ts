interface SpotifyRow {
  readonly included: boolean;
  readonly card: { readonly spotifyId: string };
}

export interface DuplicateGroup<T> {
  readonly spotifyId: string;
  readonly rows: readonly T[];
}

export function findDuplicateSpotifyIds<T extends SpotifyRow>(
  rows: readonly T[],
): readonly DuplicateGroup<T>[] {
  const groups = new Map<string, T[]>();

  for (const row of rows) {
    if (!row.included || row.card.spotifyId === '') continue;

    const matches = groups.get(row.card.spotifyId) ?? [];
    matches.push(row);
    groups.set(row.card.spotifyId, matches);
  }

  return [...groups]
    .filter(([, matches]) => matches.length > 1)
    .map(([spotifyId, matches]) => ({ spotifyId, rows: matches }));
}
