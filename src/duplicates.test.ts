import { describe, expect, it } from 'vitest';
import {
  findDuplicates,
  findDuplicateSongs,
  findDuplicateSpotifyIds,
} from './duplicates';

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

describe('findDuplicateSongs', () => {
  it('groups included titles ignoring case and surrounding spaces and classifies complete matches', () => {
    const first = {
      included: true,
      card: { song: ' Song ', author: ' Artist ', year: '2000' },
    };
    const second = {
      included: true,
      card: { song: 'song', author: 'artist', year: ' 2000 ' },
    };
    const excluded = {
      included: false,
      card: { song: 'song', author: 'Other', year: '2001' },
    };
    expect(findDuplicateSongs([first, second, excluded])).toEqual([
      { song: 'Song', rows: [first, second], match: 'complete' },
    ]);
  });

  it('marks differing or missing artist and year as partial and skips empty titles', () => {
    const row = (song: string, author: string, year: string) => ({
      included: true,
      card: { song, author, year },
    });
    const rows = [
      row('A', 'One', '2000'),
      row('a', 'Two', '2000'),
      row('B', '', '2000'),
      row('b', '', '2000'),
      row('C', 'One', ''),
      row('c', 'One', ''),
      row(' ', 'One', '2000'),
      row('', 'One', '2000'),
    ];
    expect(
      findDuplicateSongs(rows).map(({ song, match }) => ({ song, match })),
    ).toEqual([
      { song: 'A', match: 'partial' },
      { song: 'B', match: 'partial' },
      { song: 'C', match: 'partial' },
    ]);
    expect(findDuplicateSongs([])).toEqual([]);
  });
});

it('combines ID and title matches, giving ID precedence when it covers the entire title group', () => {
  const row = (song: string, spotifyId: string) => ({
    included: true,
    card: { song, spotifyId, author: 'Artist', year: '2000' },
  });
  const first = row('Same', 'id');
  const second = row('Same', 'id');
  const third = row('Different', 'id');
  expect(
    findDuplicates([first, second, third]).map((group) => group.criterion),
  ).toEqual(['spotify']);
  const other = row('Same', 'other');
  expect(
    findDuplicates([first, second, third, other]).map(
      (group) => group.criterion,
    ),
  ).toEqual(['spotify', 'song']);
  expect(
    findDuplicates([row('Empty', ''), row('empty', '')]).map(
      (group) => group.criterion,
    ),
  ).toEqual(['song']);
});
