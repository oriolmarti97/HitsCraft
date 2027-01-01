import type { Card } from '../catalog';

export interface PrintableCard {
  readonly card: Card;
  readonly collection: { readonly name: string; readonly sku: string };
  readonly gameName?: string;
  readonly qrLocale?: string;
  readonly qrColor?: string;
}

export const defaultQrColor = '#000000';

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

export function createPrintLayout(cardSize: number | undefined, cardGap: number | undefined = 0): PrintLayout | null {
  const paperWidth = 210;
  const paperHeight = 297;
  const margin = 10;

  if (
    cardSize === undefined ||
    !Number.isFinite(cardSize) ||
    paperHeight + cardSize <= paperHeight ||
    cardSize > paperWidth - margin * 2 ||
    cardGap === undefined ||
    !Number.isFinite(cardGap) ||
    cardGap < 0 ||
    !Number.isFinite(cardSize + cardGap)
  )
    return null;

  const capacity = (length: number) => {
    const remaining = (length - margin * 2 - cardSize) / (cardSize + cardGap);
    // Decimal dimensions can leave an exact fit a few rounding errors below an integer.
    return 1 + Math.floor(remaining + 4 * Number.EPSILON * remaining);
  };
  const columns = capacity(paperWidth);
  const rows = capacity(paperHeight);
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

export const cardRasterSize = (cardSize: number) => Math.ceil((cardSize * 300) / 25.4);
export const millimetersToPoints = (value: number) => (value * 72) / 25.4;

export function cardPosition(index: number, face: 'information' | 'qr', layout: PrintLayout, duplexMode: DuplexMode) {
  const slot = index % layout.cardsPerSheet;
  const column = slot % layout.columns;
  const row = Math.floor(slot / layout.columns);
  const frontX =
    (layout.paperWidth - layout.columns * layout.cardSize - (layout.columns - 1) * layout.cardGap) / 2 +
    column * (layout.cardSize + layout.cardGap);
  const frontY =
    (layout.paperHeight - layout.rows * layout.cardSize - (layout.rows - 1) * layout.cardGap) / 2 +
    row * (layout.cardSize + layout.cardGap);

  // Match the back position to the physical axis used to flip a portrait sheet.
  return {
    x: face === 'qr' && duplexMode === 'long-edge' ? layout.paperWidth - frontX - layout.cardSize : frontX,
    y: face === 'qr' && duplexMode === 'short-edge' ? layout.paperHeight - frontY - layout.cardSize : frontY,
  };
}

export const defaultQrLocale = 'es';

export class QrUrlError extends Error {
  constructor(
    readonly code: 'missingSku' | 'missingCardNumber' | 'invalidQrLocale' | 'invalidIdentifiers' | 'qrCapacityExceeded',
  ) {
    super(code);
    this.name = 'QrUrlError';
  }
}

export function validQrLocale(value: string): boolean {
  const locale = value.trim();
  if (locale === '' || locale === '.' || locale === '..') return false;

  try {
    encodeURIComponent(locale);
    return true;
  } catch {
    return false;
  }
}

export function hitsterCardUrl(sku: string, number: string, locale = defaultQrLocale): string {
  if (!sku.trim()) throw new QrUrlError('missingSku');
  if (!number.trim()) throw new QrUrlError('missingCardNumber');
  if (!validQrLocale(locale)) throw new QrUrlError('invalidQrLocale');
  if (sku === '.' || sku === '..' || number === '.' || number === '..') throw new QrUrlError('invalidIdentifiers');

  try {
    return `https://www.hitstergame.com/${encodeURIComponent(locale.trim())}/${encodeURIComponent(sku)}/${encodeURIComponent(number)}`;
  } catch {
    throw new QrUrlError('invalidIdentifiers');
  }
}
