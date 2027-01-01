export interface Card {
  readonly number: string;
  readonly spotifyId: string;
  readonly song: string;
  readonly author: string;
  readonly year: string;
}

export interface Gameset {
  readonly sku: string;
  readonly name: string;
  readonly language: string;
  readonly cards: readonly Card[];
}

export interface Catalog {
  readonly updatedOn: number;
  readonly gamesets: readonly Gameset[];
}

export class CatalogFormatError extends Error {
  readonly field: string | null;

  constructor(field: string | null) {
    super(field === null ? 'Invalid JSON' : `Invalid or missing field: ${field}`);
    this.name = 'CatalogFormatError';
    this.field = field;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readObject(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new CatalogFormatError(path);
  }

  return value;
}

function readArray(value: unknown, path: string): readonly unknown[] {
  if (!Array.isArray(value)) {
    throw new CatalogFormatError(path);
  }

  return value;
}

function readString(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new CatalogFormatError(path);
  }

  return value;
}

function readInteger(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new CatalogFormatError(path);
  }

  return value;
}

function readCard(value: unknown, path: string): Card {
  const card = readObject(value, path);
  const dataPath = `${path}.HitsCraftData`;
  const data = readObject(card.HitsCraftData, dataPath);

  return {
    number: readString(card.CardNumber, `${path}.CardNumber`),
    spotifyId: readString(card.Spotify, `${path}.Spotify`),
    song: readString(data.song, `${dataPath}.song`),
    author: readString(data.author, `${dataPath}.author`),
    year: readString(data.year, `${dataPath}.year`),
  };
}

function readGameset(value: unknown, path: string): Gameset {
  const gameset = readObject(value, path);
  const dataPath = `${path}.gameset_data`;
  const data = readObject(gameset.gameset_data, dataPath);
  const cardsPath = `${dataPath}.cards`;

  return {
    sku: readString(gameset.sku, `${path}.sku`),
    name: readString(data.gameset_name, `${dataPath}.gameset_name`),
    language: readString(data.gameset_language, `${dataPath}.gameset_language`),
    cards: readArray(data.cards, cardsPath).map((card, index) => readCard(card, `${cardsPath}[${index}]`)),
  };
}

export function parseCatalog(text: string): Catalog {
  let value: unknown;

  try {
    value = JSON.parse(text);
  } catch {
    throw new CatalogFormatError(null);
  }

  const catalog = readObject(value, '$');

  return {
    updatedOn: readInteger(catalog.updated_on, 'updated_on'),
    gamesets: readArray(catalog.gamesets, 'gamesets').map((gameset, index) =>
      readGameset(gameset, `gamesets[${index}]`),
    ),
  };
}
