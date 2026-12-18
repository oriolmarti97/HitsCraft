import { messages } from './locales/en';

interface StatisticsRow {
  readonly included: boolean;
  readonly gameset: { readonly name: string; readonly sku: string };
  readonly card: {
    readonly number: string;
    readonly song: string;
    readonly author: string;
    readonly year: string;
  };
}

const fields = [
  {
    key: 'collection',
    label: messages.review.collection,
    value: (row: StatisticsRow) => row.gameset.name,
  },
  {
    key: 'sku',
    label: messages.gameset.sku,
    value: (row: StatisticsRow) => row.gameset.sku,
  },
  {
    key: 'number',
    label: messages.gameset.number,
    value: (row: StatisticsRow) => row.card.number,
  },
  {
    key: 'song',
    label: messages.gameset.song,
    value: (row: StatisticsRow) => row.card.song,
  },
  {
    key: 'author',
    label: messages.gameset.author,
    value: (row: StatisticsRow) => row.card.author,
  },
  {
    key: 'year',
    label: messages.gameset.year,
    value: (row: StatisticsRow) => row.card.year,
  },
] as const;

function summarize(rows: readonly StatisticsRow[]) {
  if (!rows.length) return [];

  return fields.map(({ key, label, value }) => {
    const lengths = rows.map((row) => Array.from(value(row)).length);
    const total = lengths.reduce((sum, length) => sum + length, 0);

    return {
      key,
      label,
      min: lengths.reduce((a, b) => Math.min(a, b)),
      max: lengths.reduce((a, b) => Math.max(a, b)),
      average: total / rows.length,
    };
  });
}

export function fieldLengths(rows: readonly StatisticsRow[]) {
  return {
    all: summarize(rows),
    included: summarize(rows.filter((row) => row.included)),
  };
}
