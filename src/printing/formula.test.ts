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

test.each(['year / 0', 'year +', 'window', '1;2', '1e1000', '((1)'])(
  'rejects invalid formula %s',
  (expression) => {
    expect(() => evaluateFormula(expression, { year: 2025 })).toThrow();
  },
);
