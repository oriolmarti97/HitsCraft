function finite(value: number): number {
  if (!Number.isFinite(value)) throw new Error('Invalid formula');
  return value;
}

export function evaluateFormula(expression: string, values: Readonly<Record<string, number>>): number {
  const tokens = expression.match(/\d+(?:\.\d+)?|[a-zA-Z]+|\S/g) ?? [];
  let index = 0;

  const atom = (): number => {
    let sign = 1;
    while (tokens[index] === '+' || tokens[index] === '-') {
      if (tokens[index++] === '-') sign = -sign;
    }

    const token = tokens[index++];
    if (token === '(') {
      const value = sum();
      if (tokens[index++] !== ')') throw new Error('Invalid formula');
      return sign * value;
    }
    if (token && /^\d/.test(token)) return sign * finite(Number(token));
    if (token && Object.hasOwn(values, token)) return sign * finite(values[token]);
    throw new Error('Invalid formula');
  };

  const product = (): number => {
    let value = atom();
    while (['*', '/', '%'].includes(tokens[index] ?? '')) {
      const operator = tokens[index++];
      const right = atom();
      value = finite(operator === '*' ? value * right : operator === '/' ? value / right : value % right);
    }
    return value;
  };

  const sum = (): number => {
    let value = product();
    while (tokens[index] === '+' || tokens[index] === '-') {
      const operator = tokens[index++];
      const right = product();
      value = finite(operator === '+' ? value + right : value - right);
    }
    return value;
  };

  const result = sum();
  if (index !== tokens.length) throw new Error('Invalid formula');
  return result;
}
