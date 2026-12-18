import { describe, expect, it } from 'vitest';
import {
  cardPosition,
  cardsPerSheet,
  hitsterCardUrl,
  millimetersToPoints,
  printLayout,
} from './layout';

describe('print layout', () => {
  it('aligns every back with its front for long-edge duplex printing', () => {
    for (let index = 0; index < cardsPerSheet; index += 1) {
      const front = cardPosition(index, 'information');
      const back = cardPosition(index, 'qr');
      expect(front.x + back.x + printLayout.cardSize).toBe(
        printLayout.paperWidth,
      );
      expect(front.y).toBe(back.y);
      expect(front.x).toBeGreaterThanOrEqual(10);
      expect(front.y).toBeGreaterThanOrEqual(10);
      expect(front.y + printLayout.cardSize).toBeLessThanOrEqual(
        printLayout.paperHeight - 10,
      );
    }
  });

  it('keeps partially filled sheets in the same grid positions', () => {
    expect(cardPosition(0, 'information')).toEqual({ x: 15, y: 28.5 });
    expect(cardPosition(0, 'qr')).toEqual({ x: 135, y: 28.5 });
    expect(cardPosition(12, 'qr')).toEqual(cardPosition(0, 'qr'));
    expect(millimetersToPoints(25.4)).toBe(72);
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
