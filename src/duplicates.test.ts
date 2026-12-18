import { describe, expect, it } from 'vitest';
import { findDuplicateSpotifyIds } from './duplicates';

describe('findDuplicateSpotifyIds', () => {
  it('groups included rows by exact Spotify ID regardless of other details', () => {
    const first = {
      included: true,
      card: { spotifyId: 'trackA', song: 'First' },
    };
    const second = {
      included: true,
      card: { spotifyId: 'trackA', song: 'Second' },
    };
    const third = {
      included: true,
      card: { spotifyId: 'trackA', song: 'Third' },
    };
    const other = {
      included: true,
      card: { spotifyId: 'trackB', song: 'First' },
    };
    const rows = [first, other, second, third];

    expect(findDuplicateSpotifyIds(rows)).toEqual([
      { spotifyId: 'trackA', rows: [first, second, third] },
    ]);
    expect(rows).toEqual([first, other, second, third]);
    expect(rows.every((row) => row.included)).toBe(true);
  });

  it('ignores unchecked rows, empty IDs, and differences in letter case', () => {
    expect(
      findDuplicateSpotifyIds([
        { included: true, card: { spotifyId: 'trackA' } },
        { included: false, card: { spotifyId: 'trackA' } },
        { included: true, card: { spotifyId: 'tracka' } },
        { included: true, card: { spotifyId: '' } },
        { included: true, card: { spotifyId: '' } },
      ]),
    ).toEqual([]);
    expect(findDuplicateSpotifyIds([])).toEqual([]);
  });
});
