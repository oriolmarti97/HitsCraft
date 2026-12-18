import type { Card } from '../catalog';

export interface PrintableCard {
  readonly card: Card;
  readonly collection: { readonly name: string; readonly sku: string };
}

export const printLayout = {
  paperWidth: 210,
  paperHeight: 297,
  cardSize: 60,
  qrSize: 32,
  columns: 3,
  rows: 4,
} as const;

export const cardsPerSheet = printLayout.columns * printLayout.rows;
export const millimetersToPoints = (value: number) => (value * 72) / 25.4;

export function cardPosition(index: number, face: 'information' | 'qr') {
  const slot = index % cardsPerSheet;
  const column = slot % printLayout.columns;
  const row = Math.floor(slot / printLayout.columns);
  const frontX =
    (printLayout.paperWidth - printLayout.columns * printLayout.cardSize) / 2 +
    column * printLayout.cardSize;

  // Mirroring columns pairs the backs with the fronts when flipping on the long edge.
  return {
    x:
      face === 'information'
        ? frontX
        : printLayout.paperWidth - frontX - printLayout.cardSize,
    y:
      (printLayout.paperHeight - printLayout.rows * printLayout.cardSize) / 2 +
      row * printLayout.cardSize,
  };
}

export function hitsterCardUrl(sku: string, number: string): string {
  if (!sku.trim() || !number.trim())
    throw new Error('Missing collection SKU or card number');
  return `https://www.hitstergame.com/es/${encodeURIComponent(sku)}/${encodeURIComponent(number)}`;
}
