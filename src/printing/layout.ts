import type { Card } from '../catalog';

export interface PrintableCard {
  readonly card: Card;
  readonly collection: { readonly name: string; readonly sku: string };
  readonly gameName?: string;
}

export type DuplexMode = 'long-edge' | 'short-edge';

export interface PrintSettings {
  readonly cardSize: number;
  readonly cardGap: number;
  readonly duplexMode: DuplexMode;
}

export const defaultPrintSettings: PrintSettings = {
  cardSize: 60,
  cardGap: 0,
  duplexMode: 'long-edge',
};

export interface PrintLayout {
  readonly paperWidth: number;
  readonly paperHeight: number;
  readonly cardSize: number;
  readonly cardGap: number;
  readonly columns: number;
  readonly rows: number;
  readonly cardsPerSheet: number;
}

export function createPrintLayout(
  cardSize: number | undefined,
  cardGap: number | undefined = 0,
): PrintLayout | null {
  const paperWidth = 210;
  const paperHeight = 297;
  const margin = 10;
  if (
    cardSize === undefined ||
    !Number.isFinite(cardSize) ||
    cardSize <= 0 ||
    cardSize > paperWidth - margin * 2 ||
    cardGap === undefined ||
    !Number.isFinite(cardGap) ||
    cardGap < 0 ||
    !Number.isFinite(cardSize + cardGap)
  )
    return null;
  const columns =
    1 + Math.floor((paperWidth - margin * 2 - cardSize) / (cardSize + cardGap));
  const rows =
    1 +
    Math.floor((paperHeight - margin * 2 - cardSize) / (cardSize + cardGap));
  const cardsPerSheet = columns * rows;
  if (!Number.isSafeInteger(cardsPerSheet) || cardsPerSheet < 1) return null;
  return {
    paperWidth,
    paperHeight,
    cardSize,
    cardGap,
    columns,
    rows,
    cardsPerSheet,
  };
}

export const cardRasterSize = (cardSize: number) =>
  Math.ceil((cardSize * 300) / 25.4);
export const millimetersToPoints = (value: number) => (value * 72) / 25.4;

export function cardPosition(
  index: number,
  face: 'information' | 'qr',
  layout: PrintLayout,
  duplexMode: DuplexMode,
) {
  const slot = index % layout.cardsPerSheet;
  const column = slot % layout.columns;
  const row = Math.floor(slot / layout.columns);
  const frontX =
    (layout.paperWidth -
      layout.columns * layout.cardSize -
      (layout.columns - 1) * layout.cardGap) /
      2 +
    column * (layout.cardSize + layout.cardGap);
  const frontY =
    (layout.paperHeight -
      layout.rows * layout.cardSize -
      (layout.rows - 1) * layout.cardGap) /
      2 +
    row * (layout.cardSize + layout.cardGap);

  // Match the back position to the physical axis used to flip a portrait sheet.
  return {
    x:
      face === 'qr' && duplexMode === 'long-edge'
        ? layout.paperWidth - frontX - layout.cardSize
        : frontX,
    y:
      face === 'qr' && duplexMode === 'short-edge'
        ? layout.paperHeight - frontY - layout.cardSize
        : frontY,
  };
}

export function hitsterCardUrl(sku: string, number: string): string {
  if (!sku.trim() || !number.trim())
    throw new Error('Missing collection SKU or card number');
  return `https://www.hitstergame.com/es/${encodeURIComponent(sku)}/${encodeURIComponent(number)}`;
}
