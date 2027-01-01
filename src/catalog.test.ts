import { describe, expect, it } from 'vitest';
import { CatalogFormatError, parseCatalog } from './catalog';

const card = {
  CardNumber: '00225',
  Spotify: '7s25THrKz86DM225dOYwnr',
  HitsCraftData: {
    song: 'Nom cançó',
    author: 'Nom autor',
    year: '2025',
  },
};

function catalogWithCards(cards: unknown) {
  return JSON.stringify({
    updated_on: 1795161861,
    gamesets: [
      {
        sku: 'aaaa0103',
        gameset_data: {
          gameset_language: 'Mexico',
          gameset_name: 'Hitster Bingo',
          cards,
        },
      },
    ],
  });
}

describe('parseCatalog', () => {
  it('preserves the gameset metadata and reads nested song details', () => {
    expect(parseCatalog(catalogWithCards([card]))).toEqual({
      updatedOn: 1795161861,
      gamesets: [
        {
          sku: 'aaaa0103',
          language: 'Mexico',
          name: 'Hitster Bingo',
          cards: [
            {
              number: '00225',
              spotifyId: '7s25THrKz86DM225dOYwnr',
              song: 'Nom cançó',
              author: 'Nom autor',
              year: '2025',
            },
          ],
        },
      ],
    });
  });

  it('preserves independent repeated identifiers, Unicode and control characters without copying extra fields', () => {
    const data = { ...card.HitsCraftData, song: '🪩\u0000 & <歌>', author: '' };
    const repeated = { ...card, HitsCraftData: data, ['__proto__']: { injected: true } };
    const [first, second] = parseCatalog(catalogWithCards([repeated, repeated])).gamesets[0].cards;
    expect(first).toEqual({ number: '00225', spotifyId: card.Spotify, ...data });
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(first).not.toHaveProperty('injected');
  });

  it('rejects a card that only provides flat song details', () => {
    const input = catalogWithCards([
      {
        CardNumber: '00224',
        Spotify: '1Ev18ptTlc3CBQMmKsIfjY',
        ArtistType: 'solo',
        HitsCraft_song: 'Nom cançó',
        HitsCraft_author: 'Nom autor',
        HitsCraft_year: 2020,
      },
    ]);

    expect(() => parseCatalog(input)).toThrow(
      new CatalogFormatError('gamesets[0].gameset_data.cards[0].HitsCraftData'),
    );
  });

  it('accepts empty catalogs and empty gamesets', () => {
    expect(parseCatalog('{"updated_on":0,"gamesets":[]}').gamesets).toEqual([]);
    expect(parseCatalog(catalogWithCards([])).gamesets[0]?.cards).toEqual([]);
  });

  it.each([
    ['{', null],
    ['null', '$'],
    ['{"updated_on":"1795161861","gamesets":[]}', 'updated_on'],
    ['{"updated_on":0,"gamesets":{}}', 'gamesets'],
    ['{"updated_on":0,"gamesets":[{"sku":"x","gameset_data":{}}]}', 'gamesets[0].gameset_data.gameset_name'],
    [catalogWithCards({}), 'gamesets[0].gameset_data.cards'],
    [catalogWithCards([card, { ...card, CardNumber: 225 }]), 'gamesets[0].gameset_data.cards[1].CardNumber'],
    [
      catalogWithCards([{ CardNumber: card.CardNumber, Spotify: card.Spotify }]),
      'gamesets[0].gameset_data.cards[0].HitsCraftData',
    ],
    [catalogWithCards([{ ...card, HitsCraftData: null }]), 'gamesets[0].gameset_data.cards[0].HitsCraftData'],
    [
      catalogWithCards([{ ...card, HitsCraftData: { ...card.HitsCraftData, year: 2025 } }]),
      'gamesets[0].gameset_data.cards[0].HitsCraftData.year',
    ],
  ])('pinpoints the invalid field in %s', (input, field) => {
    expect(() => parseCatalog(input)).toThrow(new CatalogFormatError(field));
  });
});
