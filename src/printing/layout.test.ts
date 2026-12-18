import { describe, expect, it } from 'vitest';
import {
  cardPosition,
  createPrintLayout,
  hitsterCardUrl,
  millimetersToPoints,
} from './layout';

describe('print layout', () => {
  it.each([45.5, 50, 60, 70, 95, 190])(
    'aligns both duplex modes for %s mm cards',
    (size) => {
      const layout = createPrintLayout(size);
      if (!layout) throw new Error('Expected a valid layout');
      for (const mode of ['long-edge', 'short-edge'] as const) {
        for (let index = 0; index < layout.cardsPerSheet; index += 1) {
          const front = cardPosition(index, 'information', layout, mode);
          const back = cardPosition(index, 'qr', layout, mode);
          if (mode === 'long-edge') {
            expect(front.x + back.x + layout.cardSize).toBeCloseTo(
              layout.paperWidth,
            );
            expect(front.y).toBe(back.y);
          } else {
            expect(front.x).toBe(back.x);
            expect(front.y + back.y + layout.cardSize).toBeCloseTo(
              layout.paperHeight,
            );
          }
          expect(front.x).toBeGreaterThanOrEqual(10);
          expect(front.y).toBeGreaterThanOrEqual(10);
          expect(front.y + size).toBeLessThanOrEqual(layout.paperHeight - 10);
          expect(front.x + size).toBeLessThanOrEqual(layout.paperWidth - 10);
        }
      }
    },
  );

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
    expect(cardPosition(12, 'qr', layout, 'short-edge')).toEqual(
      cardPosition(0, 'qr', layout, 'short-edge'),
    );
    expect(millimetersToPoints(25.4)).toBe(72);
  });

  it('recalculates capacity when changing card size', () => {
    expect(createPrintLayout(50)?.cardsPerSheet).toBe(15);
    expect(createPrintLayout(70)?.cardsPerSheet).toBe(6);
    expect(createPrintLayout(190)?.cardsPerSheet).toBe(1);
  });

  it.each([
    undefined,
    0,
    -1,
    190.1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    1e-100,
  ])('rejects invalid or unusable sizes (%s)', (size) => {
    expect(createPrintLayout(size)).toBeNull();
  });
});

describe('hitsterCardUrl', () => {
  it('uses the collection SKU and preserves leading zeroes in the card number', () => {
    expect(hitsterCardUrl('aaaa0008', '00334')).toBe(
      'https://www.hitstergame.com/es/aaaa0008/00334',
    );
    expect(hitsterCardUrl('set/a', '00?1')).toBe(
      'https://www.hitstergame.com/es/set%2Fa/00%3F1',
    );
  });

  it('reports a missing address instead of producing an unusable QR', () => {
    expect(() => hitsterCardUrl('', '001')).toThrow();
    expect(() => hitsterCardUrl('set', ' ')).toThrow();
  });
});
