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

interface SongRow {
  readonly included: boolean;
  readonly card: {
    readonly song: string;
    readonly author: string;
    readonly year: string;
  };
}

export interface DuplicateSongGroup<T> {
  readonly song: string;
  readonly rows: readonly T[];
  readonly match: 'complete' | 'partial';
}

const normalize = (value: string) => value.trim().toLowerCase();

export function findDuplicateSongs<T extends SongRow>(
  rows: readonly T[],
): readonly DuplicateSongGroup<T>[] {
  const groups = new Map<string, T[]>();

  for (const row of rows) {
    const song = normalize(row.card.song);
    if (!row.included || !song) continue;
    const matches = groups.get(song) ?? [];
    matches.push(row);
    groups.set(song, matches);
  }

  return [...groups.values()]
    .filter((matches) => matches.length > 1)
    .map((matches) => ({
      song: matches[0].card.song.trim(),
      rows: matches,
      match: classifySongMatch(matches),
    }));
}

export function classifySongMatch(
  rows: readonly SongRow[],
): 'complete' | 'partial' {
  const first = rows[0];
  if (!first || rows.length < 2) return 'partial';
  const song = normalize(first.card.song);
  const author = normalize(first.card.author);
  const year = normalize(first.card.year);
  return song !== '' &&
    author !== '' &&
    year !== '' &&
    rows.every(
      (row) =>
        normalize(row.card.song) === song &&
        normalize(row.card.author) === author &&
        normalize(row.card.year) === year,
    )
    ? 'complete'
    : 'partial';
}

export function findDuplicates<T extends SongRow & SpotifyRow>(
  rows: readonly T[],
) {
  const spotifyGroups = findDuplicateSpotifyIds(rows).map((group) => ({
    criterion: 'spotify' as const,
    label: group.spotifyId,
    rows: group.rows,
  }));
  const songGroups = findDuplicateSongs(rows)
    .filter(({ rows: matches }) => {
      const firstId = matches[0].card.spotifyId;
      return (
        firstId === '' || matches.some((row) => row.card.spotifyId !== firstId)
      );
    })
    .map((group) => ({
      criterion: 'song' as const,
      label: group.song,
      rows: group.rows,
    }));
  return [...spotifyGroups, ...songGroups];
}
