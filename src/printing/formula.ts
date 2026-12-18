export function evaluateFormula(
  expression: string,
  values: Readonly<Record<string, number>>,
): number {
  const tokens =
    expression
      .match(/\s*(?:(\d+(?:\.\d+)?)|([a-zA-Z]+)|(.))/g)
      ?.map((token) => token.trim()) ?? [];
  let index = 0;
  const atom = (): number => {
    const token = tokens[index++];
    if (token === '-') return -atom();
    if (token === '+') return atom();
    if (token === '(') {
      const value = sum();
      if (tokens[index++] !== ')') throw new Error('Invalid formula');
      return value;
    }
    if (token && /^\d+(?:\.\d+)?$/.test(token)) return Number(token);
    if (token && Object.hasOwn(values, token)) return values[token] ?? 0;
    throw new Error('Invalid formula');
  };
  const product = (): number => {
    let value = atom();
    while (['*', '/', '%'].includes(tokens[index] ?? '')) {
      const operator = tokens[index++];
      const right = atom();
      value =
        operator === '*'
          ? value * right
          : operator === '/'
            ? value / right
            : value % right;
    }
    return value;
  };
  const sum = (): number => {
    let value = product();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = product();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  const result = sum();
  if (index !== tokens.length || !Number.isFinite(result))
    throw new Error('Invalid formula');
  return result;
}
