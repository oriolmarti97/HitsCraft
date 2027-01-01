import { describe, expect, it } from 'vitest';
import { cardPosition, cardRasterSize, createPrintLayout, hitsterCardUrl, millimetersToPoints } from './layout';

describe('print layout', () => {
  it.each([45.5, 50, 60, 70, 95, 190])('aligns both duplex modes for %s mm cards', (size) => {
    const layout = createPrintLayout(size);
    if (!layout) throw new Error('Expected a valid layout');
    for (const mode of ['long-edge', 'short-edge'] as const) {
      for (let index = 0; index < layout.cardsPerSheet; index += 1) {
        const front = cardPosition(index, 'information', layout, mode);
        const back = cardPosition(index, 'qr', layout, mode);
        if (mode === 'long-edge') {
          expect(front.x + back.x + layout.cardSize).toBeCloseTo(layout.paperWidth);
          expect(front.y).toBe(back.y);
        } else {
          expect(front.x).toBe(back.x);
          expect(front.y + back.y + layout.cardSize).toBeCloseTo(layout.paperHeight);
        }
        expect(front.x).toBeGreaterThanOrEqual(10);
        expect(front.y).toBeGreaterThanOrEqual(10);
        expect(front.y + size).toBeLessThanOrEqual(layout.paperHeight - 10);
        expect(front.x + size).toBeLessThanOrEqual(layout.paperWidth - 10);
      }
    }
  });

  it('keeps partially filled sheets in the same grid positions', () => {
    const layout = createPrintLayout(60);
    if (!layout) throw new Error('Expected a valid layout');
    expect(layout.cardsPerSheet).toBe(12);
    expect(cardPosition(0, 'information', layout, 'long-edge')).toEqual({
      x: 15,
      y: 28.5,
    });
    expect(cardPosition(0, 'qr', layout, 'long-edge')).toEqual({
      x: 135,
      y: 28.5,
    });
    expect(cardPosition(12, 'qr', layout, 'short-edge')).toEqual(cardPosition(0, 'qr', layout, 'short-edge'));
    expect(millimetersToPoints(25.4)).toBe(72);
  });

  it('recalculates capacity when changing card size', () => {
    expect(createPrintLayout(50)?.cardsPerSheet).toBe(15);
    expect(createPrintLayout(70)?.cardsPerSheet).toBe(6);
    expect(createPrintLayout(190)?.cardsPerSheet).toBe(1);
  });

  it('matches integer tenths of a millimeter at exact and near-exact grid boundaries', () => {
    for (const [axis, available] of [
      ['columns', 1900],
      ['rows', 2770],
    ] as const) {
      for (let count = 2; count <= 12; count++) {
        for (let gap = 0; gap <= 100; gap++) {
          const size = (available - (count - 1) * gap) / count;
          if (!Number.isInteger(size)) continue;
          expect(createPrintLayout(size / 10, gap / 10)?.[axis]).toBe(count);
          expect(createPrintLayout(size / 10 + 1e-8, gap / 10)?.[axis]).toBe(count - 1);
        }
      }
    }
  });

  it('rejects sizes whose edges collapse even when spacing keeps the grid count finite', () => {
    expect(createPrintLayout(1e-100, 1)).toBeNull();
    expect(createPrintLayout(60, Number.MAX_VALUE)?.cardsPerSheet).toBe(1);
  });

  it('rounds up to at least 300 dpi for A4 card sizes', () => {
    expect([25.4, 60, 94.9, 190].map(cardRasterSize)).toEqual([300, 709, 1121, 2245]);
  });

  it.each(['long-edge', 'short-edge'] as const)('spaces and aligns cards for %s printing', (mode) => {
    const layout = createPrintLayout(60, 6);
    if (!layout) throw new Error('Expected a valid layout');
    expect([layout.columns, layout.rows, layout.cardsPerSheet]).toEqual([2, 4, 8]);
    const first = cardPosition(0, 'information', layout, mode);
    const next = cardPosition(1, 'information', layout, mode);
    const below = cardPosition(2, 'information', layout, mode);
    expect(next.x - first.x - layout.cardSize).toBe(6);
    expect(below.y - first.y - layout.cardSize).toBe(6);
    for (let index = 0; index < layout.cardsPerSheet; index += 1) {
      const front = cardPosition(index, 'information', layout, mode);
      const back = cardPosition(index, 'qr', layout, mode);
      if (mode === 'long-edge') {
        expect(front.x + back.x + 60).toBeCloseTo(layout.paperWidth);
        expect(front.y).toBe(back.y);
      } else {
        expect(front.y + back.y + 60).toBeCloseTo(layout.paperHeight);
        expect(front.x).toBe(back.x);
      }
    }
  });

  it('handles fractional spacing, single-card grids and invalid spacing', () => {
    expect(createPrintLayout(60, 0)?.cardsPerSheet).toBe(12);
    expect(createPrintLayout(60, 0.5)?.cardsPerSheet).toBe(12);
    expect(createPrintLayout(190, 500)?.cardsPerSheet).toBe(1);
    for (const gap of [-1, Number.NaN, Number.POSITIVE_INFINITY]) expect(createPrintLayout(60, gap)).toBeNull();
  });

  it.each([undefined, 0, -1, 190.1, Number.NaN, Number.POSITIVE_INFINITY, 1e-100])(
    'rejects invalid or unusable sizes (%s)',
    (size) => {
      expect(createPrintLayout(size)).toBeNull();
    },
  );
});

describe('hitsterCardUrl', () => {
  it('keeps Unicode and already escaped values in their original path segments', () => {
    const url = new URL(hitsterCardUrl('國/à', '000%2f🪩', ' ç/á '));
    expect(url.pathname.split('/').map(decodeURIComponent)).toEqual(['', 'ç/á', '國/à', '000%2f🪩']);
    expect(() => hitsterCardUrl('set', '\ud800')).toThrow('invalidIdentifiers');
  });

  it('uses the collection SKU and preserves leading zeroes in the card number', () => {
    expect(hitsterCardUrl('aaaa0008', '00334')).toBe('https://www.hitstergame.com/es/aaaa0008/00334');
    expect(hitsterCardUrl('set/a', '00?1')).toBe('https://www.hitstergame.com/es/set%2Fa/00%3F1');
  });

  it('reports a missing address instead of producing an unusable QR', () => {
    expect(() => hitsterCardUrl('', '001')).toThrow();
    expect(() => hitsterCardUrl('set', ' ')).toThrow();
  });

  it.each(['.', '..'])('rejects the special path segment %s in either identifier', (segment) => {
    expect(() => hitsterCardUrl(segment, '001')).toThrow('invalidIdentifiers');
    expect(() => hitsterCardUrl('set', segment)).toThrow('invalidIdentifiers');
  });

  it('preserves ordinary identifiers when the resulting URL is parsed', () => {
    const url = new URL(hitsterCardUrl('set.a', '00.1'));
    expect(url.pathname).toBe('/es/set.a/00.1');
  });

  it('uses the selected or custom locale as one encoded path segment', () => {
    expect(hitsterCardUrl('set', '001', 'fr')).toBe('https://www.hitstergame.com/fr/set/001');
    expect(hitsterCardUrl('set', '001', ' custom/locale ')).toBe('https://www.hitstergame.com/custom%2Flocale/set/001');
    for (const locale of ['', ' ', '.', '..', '\ud800']) expect(() => hitsterCardUrl('set', '001', locale)).toThrow();
  });
});
