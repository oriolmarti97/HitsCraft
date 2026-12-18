import { expect, test } from 'vitest';
import { fieldLengths } from './review-statistics';

test('summarizes all and included cards, including edits, empty values and Unicode', () => {
  const rows = [
    {
      included: true,
      gameset: { name: 'Set', sku: 'A' },
      card: { number: '001', song: '🎵a', author: '', year: '2020' },
    },
    {
      included: false,
      gameset: { name: 'Other', sku: 'XYZ' },
      card: { number: '02', song: 'abcd', author: 'A', year: '99' },
    },
  ];
  const result = fieldLengths(rows);
  expect(result.all.find((field) => field.key === 'song')).toMatchObject({
    min: 2,
    max: 4,
    average: 3,
  });
  expect(result.included.find((field) => field.key === 'song')).toMatchObject({
    min: 2,
    max: 2,
    average: 2,
  });
  expect(result.all.find((field) => field.key === 'author')).toMatchObject({
    min: 0,
    max: 1,
    average: 0.5,
  });
  expect(result.all.map((field) => field.key)).toEqual([
    'collection',
    'sku',
    'number',
    'song',
    'author',
    'year',
  ]);
  expect(
    fieldLengths(rows.map((row) => ({ ...row, included: false }))).included,
  ).toEqual([]);
  expect(fieldLengths([])).toEqual({ all: [], included: [] });
});
