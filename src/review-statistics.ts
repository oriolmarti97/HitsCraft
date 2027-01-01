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

interface LengthTotals {
  min: number;
  max: number;
  total: number;
}

function record(totals: LengthTotals, length: number) {
  totals.min = Math.min(totals.min, length);
  totals.max = Math.max(totals.max, length);
  totals.total += length;
}

export function fieldLengths(rows: readonly StatisticsRow[]) {
  const includedCount = rows.reduce((count, row) => count + Number(row.included), 0);
  const fieldsWithTotals = fields.map(({ key, label, value }) => {
    const all = { min: Infinity, max: 0, total: 0 };
    const included = { ...all };

    for (const row of rows) {
      const length = Array.from(value(row)).length;
      record(all, length);
      if (row.included) record(included, length);
    }

    return { key, label, all, included };
  });

  function summarize(group: 'all' | 'included', count: number) {
    if (count === 0) return [];
    return fieldsWithTotals.map(({ key, label, [group]: { min, max, total } }) => ({
      key,
      label,
      min,
      max,
      average: total / count,
    }));
  }

  return { all: summarize('all', rows.length), included: summarize('included', includedCount) };
}
