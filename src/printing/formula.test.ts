import { expect, test } from 'vitest';
import { evaluateFormula } from './formula';

test('calculates using card values, precedence and parentheses', () => {
  expect(
    evaluateFormula('(year * 17 + cardNumber % 31) % 360', {
      year: 2025,
      cardNumber: 34,
    }),
  ).toBe(228);
  expect(evaluateFormula('-2 * (3 + 4)', {})).toBe(-14);
});

test.each(['year / 0', 'year +', 'window', '1;2', '1e1000', '((1)'])('rejects invalid formula %s', (expression) => {
  expect(() => evaluateFormula(expression, { year: 2025 })).toThrow();
});

test('supports unary signs, whitespace and left-associative operations', () => {
  expect(evaluateFormula('  - - +2.5 * (3 - -1) / 2 % 3  ', {})).toBe(2);
  expect(evaluateFormula('20 / 5 / 2 - 3 - 1', {})).toBe(-2);
});

test.each(['1 / (1 / 0)', '1 / (year * 2)', '1 / (year + year)', '5 % 0', '1 / year'])(
  'rejects non-finite intermediate values in %s',
  (expression) => {
    expect(() =>
      evaluateFormula(expression, { year: expression === '1 / year' ? Infinity : Number.MAX_VALUE }),
    ).toThrow('Invalid formula');
  },
);

test('rejects overflowing number literals and inherited properties', () => {
  expect(() => evaluateFormula('1 / ' + '9'.repeat(310), {})).toThrow('Invalid formula');
  expect(() => evaluateFormula('constructor', {})).toThrow('Invalid formula');
});

test('handles long sign sequences without recursion', () => {
  expect(evaluateFormula('-'.repeat(20_001) + '1', {})).toBe(-1);
});
