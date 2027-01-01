import { expect, test } from 'vitest';
import { buildCardSvg, SvgTemplateError, validateTemplate } from './svg-templates';
import { defaultTemplatePreset, templatePresets } from './template-presets';
import { evaluateFormula } from './formula';
import { renderCardFace } from './template';
import { createCardTemplateValidation } from '../template-previews';
import QRCode from 'qrcode';

const item = {
  card: {
    number: '00001',
    spotifyId: 'track',
    song: '<script> & "song" {{year}}',
    author: 'Artist',
    year: '2020',
  },
  collection: { name: 'My collection', sku: 'aaaa0008' },
  gameName: 'My game',
};

test.each([
  {
    template:
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text>&#72;itsCraftGameNameMarker</text><!--{{gameName}}--></svg>',
    gameName: '--',
  },
  {
    template: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text>]]{{gameName}}></text></svg>',
    gameName: '',
  },
  {
    template: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text>{{gameName}}></text></svg>',
    gameName: ']]',
  },
])('does not reuse game name validation across XML boundaries', ({ template, gameName }) => {
  const preparation = createCardTemplateValidation(template, [item], 'information');
  expect(preparation.prepareNext(1)).toBe(true);
  const validate = preparation.finish();
  expect(validate.dependentChunk(gameName, 0, 1)).toHaveLength(1);
  expect(() => buildCardSvg(template, { ...item, gameName })).toThrow(new SvgTemplateError('invalidSvg'));
});

test('encodes the configured locale in the generated QR modules', () => {
  const source = defaultTemplatePreset.templates.qr;
  for (const locale of ['es', 'fr', 'custom-locale']) {
    const svg = buildCardSvg(source, { ...item, qrLocale: locale });
    const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
    const modules = QRCode.create(`https://www.hitstergame.com/${locale}/aaaa0008/00001`, {
      errorCorrectionLevel: 'M',
    }).modules;
    const path = document.querySelector('path[fill="#000000"]');
    expect(path?.parentElement?.getAttribute('viewBox')).toBe(`0 0 ${modules.size} ${modules.size}`);
    const context = window.document.createElement('canvas').getContext('2d');
    if (!context || !path) throw new Error('QR path or canvas is unavailable');
    const shape = new Path2D(path.getAttribute('d') ?? '');
    for (let row = 0; row < modules.size; row += 1) {
      for (let column = 0; column < modules.size; column += 1) {
        expect(context.isPointInPath(shape, column + 0.5, row + 0.5)).toBe(Boolean(modules.get(row, column)));
      }
    }
  }
});

test.each([
  ['#000000', '#ffffff'],
  ['#123456', '#edcba9'],
  ['#ffffff', '#000000'],
])('uses QR color %s and inverse background %s', (color, background) => {
  const source = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1">{{qr}}</svg>';
  const svg = buildCardSvg(source, { ...item, qrColor: color });
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(parsed.querySelector('svg svg > rect')?.getAttribute('fill')).toBe(background);
  expect(parsed.querySelector('svg svg > path')?.getAttribute('fill')).toBe(color);
});

test('renders XHTML text in the exported card image', async () => {
  const withText = await renderCardFace(item, defaultTemplatePreset.templates.information);
  const withoutText = await renderCardFace(
    { ...item, card: { ...item.card, song: '', author: '' } },
    defaultTemplatePreset.templates.information,
  );
  expect(withText).not.toBe(withoutText);
});

test.each(templatePresets)('wraps author and song using SVG layout in $id', (preset) => {
  const value = 'A reasonably long name with words to wrap across two lines';
  const svg = buildCardSvg(preset.templates.information, {
    ...item,
    card: { ...item.card, song: value, author: value },
  });
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const matching = [...parsed.querySelectorAll('div')].filter((text) => text.textContent === value);
  expect(matching).toHaveLength(2);
  for (const text of matching) expect(text.getAttribute('class')).toBe('card-text');
});

test.each(templatePresets)('centers and wraps text within the card in $id', (preset) => {
  const song = 'A reasonably long name with words to wrap across two lines';
  const svg = buildCardSvg(preset.templates.information, {
    ...item,
    card: { ...item.card, song },
  });
  const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
  const root = document.importNode(parsed.documentElement, true);
  document.body.append(root);
  try {
    const div = [...root.querySelectorAll('div')].find((element) => element.textContent === song);
    expect(div).toBeDefined();
    if (!div) throw new Error('Song element not found');
    const range = document.createRange();
    range.selectNodeContents(div);
    expect(range.getClientRects().length).toBeGreaterThan(1);
    const style = getComputedStyle(div);
    expect(style.textAlign).toBe('center');
    expect(style.alignItems).toBe('center');
    expect(style.fontFamily).toContain('system-ui');
  } finally {
    root.remove();
  }
});

test('evaluates editable SVG formulas and reports invalid expressions', () => {
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect fill="hsl({{= (year + cardNumber) % 360}}, 44%, 18%)" /></svg>';
  expect(buildCardSvg(source, item)).toContain('hsl(221, 44%, 18%)');
  expect(() => buildCardSvg(source.replace('year + cardNumber', 'year / 0'), item)).toThrow(
    new SvgTemplateError('invalidFormula'),
  );
});

test.each(templatePresets)('renders both faces of the $id preset', (preset) => {
  const information = new DOMParser().parseFromString(
    buildCardSvg(preset.templates.information, item),
    'image/svg+xml',
  );
  const text = information.documentElement.textContent;
  for (const value of [
    item.card.author,
    item.card.year,
    item.card.song,
    item.gameName,
    item.collection.name,
    item.card.number,
  ]) {
    expect(text).toContain(value);
  }
  const collection = [...information.querySelectorAll('text')].find(
    (element) => element.textContent === item.collection.name,
  );
  const number = [...information.querySelectorAll('text')].find((element) => element.textContent === item.card.number);
  const game = [...information.querySelectorAll('text')].find((element) => element.textContent === item.gameName);
  expect(collection?.getAttribute('text-anchor')).toBe('end');
  expect(number?.getAttribute('text-anchor')).toBe('end');
  expect(Number(collection?.getAttribute('y'))).toBeLessThan(Number(number?.getAttribute('y')));
  expect(Number(game?.getAttribute('font-size'))).toBeGreaterThan(Number(collection?.getAttribute('font-size')));
  const qr = new DOMParser().parseFromString(buildCardSvg(preset.templates.qr, item), 'image/svg+xml');
  expect(qr.querySelector('path[fill="#000000"]')).not.toBeNull();
  const qrGame = [...qr.querySelectorAll('text')].find((element) => element.textContent === item.gameName);
  expect(qrGame?.getAttribute('font-size')).toBe(game?.getAttribute('font-size'));
  expect(qrGame?.getAttribute('font-weight')).toBe(game?.getAttribute('font-weight'));
});

test.each(templatePresets)('uses per-card colors on the $id information face', (preset) => {
  const formula =
    preset.id === 'plum-teal' ? '(year * 17 + cardNumber % 31 / 4) % 360' : '(year * 17 + cardNumber % 31) % 360';
  for (const card of [item.card, { ...item.card, year: '1999' }, { ...item.card, number: '00002' }]) {
    const svg = buildCardSvg(preset.templates.information, { ...item, card });
    expect(svg).toContain(
      `hsl(${evaluateFormula(formula, { year: Number(card.year), cardNumber: Number(card.number) })}, 44%, 18%)`,
    );
  }
  expect(
    buildCardSvg(preset.templates.qr, {
      ...item,
      card: { ...item.card, year: '1999' },
    }),
  ).toBe(buildCardSvg(preset.templates.qr, item));
});

test('keeps consecutive years in separate hue ranges in the default template', () => {
  const hues = (year: string) =>
    new Set(
      Array.from({ length: 31 }, (_, number) => {
        const svg = buildCardSvg(defaultTemplatePreset.templates.information, {
          ...item,
          card: { ...item.card, year, number: String(number) },
        });
        const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
        return document.querySelector('linearGradient stop')?.getAttribute('stop-color');
      }),
    );

  const firstYear = hues('2000');
  const nextYear = hues('2001');
  expect(firstYear.size).toBe(31);
  expect([...firstYear].some((hue) => nextYear.has(hue))).toBe(false);
});

test.each([
  ['', ''],
  ['Unknown', 'custom-number'],
  ['<year> & "text"', '🎵'],
  ['9999999999999999999999999', '00000000000000000000001'],
])('supports nonnumeric year %s and card number %s in color placeholders', (year, number) => {
  expect(() =>
    buildCardSvg(defaultTemplatePreset.templates.information, {
      ...item,
      card: { ...item.card, year, number },
    }),
  ).not.toThrow();
});

test('preserves custom literal background colors', () => {
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect width="60" height="60" fill="#123456" /></svg>';
  expect(buildCardSvg(source, item)).toBe(
    buildCardSvg(source, {
      ...item,
      card: { ...item.card, year: '1999', number: '00250' },
    }),
  );
});

test('keeps built-in information text readable across generated hues', () => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable');
  const luminance = () => {
    const [red = 0, green = 0, blue = 0] = context.getImageData(0, 0, 1, 1).data;
    const linear = (channel: number) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    };
    return linear(red) * 0.2126 + linear(green) * 0.7152 + linear(blue) * 0.0722;
  };
  const paint = (color: string) => {
    context.globalAlpha = 1;
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
    return luminance();
  };
  const backgrounds = Array.from({ length: 360 }, (_, hue) => [
    `hsl(${hue}, 44%, 18%)`,
    `hsl(${hue}, 44%, 20%)`,
  ]).flat();
  for (const preset of templatePresets) {
    const source = new DOMParser().parseFromString(preset.templates.information, 'image/svg+xml');
    const textLuminances = [...source.querySelectorAll('text')].map((text) =>
      paint(text.getAttribute('fill') ?? 'white'),
    );
    for (const background of backgrounds) {
      paint(background);
      // Combine decorations to test a conservative upper bound for background brightness.
      for (const circle of source.querySelectorAll('circle')) {
        context.globalAlpha = Number(circle.getAttribute('opacity') ?? '1');
        context.fillStyle = circle.getAttribute('fill') ?? 'transparent';
        context.fillRect(0, 0, 1, 1);
      }
      const backgroundLuminance = luminance();
      for (const textLuminance of textLuminances) {
        const contrast = (textLuminance + 0.05) / (backgroundLuminance + 0.05);
        expect(contrast, `${preset.id} text contrast on ${background}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

test('substitutes text as escaped data and supports both default faces', () => {
  const svg = buildCardSvg(defaultTemplatePreset.templates.information, item);
  const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(document.querySelector('script')).toBeNull();
  expect(document.documentElement.textContent).toContain(item.card.song);
  expect(document.documentElement.textContent).toContain('My game');
  const identifierTemplate =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{gameName}} / {{collectionName}} / {{collectionSku}} / {{cardNumber}} / {{spotifyId}}</text></svg>';
  expect(
    new DOMParser().parseFromString(buildCardSvg(identifierTemplate, item), 'image/svg+xml').documentElement
      .textContent,
  ).toBe('My game / My collection / aaaa0008 / 00001 / track');
  const qr = buildCardSvg(defaultTemplatePreset.templates.qr, item);
  expect(new DOMParser().parseFromString(qr, 'image/svg+xml').querySelector('path[fill="#000000"]')).not.toBeNull();
});

test('keeps the original collection name when the game name is empty', () => {
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{gameName}}|{{collectionName}}</text></svg>';
  const svg = buildCardSvg(source, { ...item, gameName: '' });
  expect(new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement.textContent).toBe('|My collection');
});

test('accepts SVG elements and CSS defined by the template', () => {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><style>.label { fill: red; }</style><text class="label" style="font-size: 4px">{{song}}</text><foreignObject width="60" height="20"><div xmlns="http://www.w3.org/1999/xhtml"><span style="letter-spacing: 1px">{{author}}</span></div></foreignObject></svg>`;
  const result = buildCardSvg(source, item);
  expect(result).toContain('letter-spacing: 1px');
  expect(result).toContain('class="label"');
});

test('reports invalid SVG and unknown placeholders', () => {
  expect(() => buildCardSvg('<svg>', item)).toThrow(SvgTemplateError);
  expect(() => buildCardSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 -60 60" />', item)).toThrow(
    SvgTemplateError,
  );
  expect(() =>
    buildCardSvg(defaultTemplatePreset.templates.information.replace('{{song}}', '{{missing}}'), item),
  ).toThrow(new SvgTemplateError('unknownPlaceholder', 'missing'));
});

test('validates viewBox substitutions with each card’s actual data', () => {
  const source = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {{=year}} 60" />';
  const invalid = { ...item, card: { ...item.card, year: '-2020' } };
  expect(() => validateTemplate(source, invalid)).toThrow(new SvgTemplateError('invalidSvg'));
  expect(() => validateTemplate(source, item)).not.toThrow();
  expect(() => buildCardSvg(source, item)).not.toThrow();
});

test('validates substituted XML characters and template markup per card', () => {
  const text = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{song}}</text></svg>';
  const invalid = { ...item, card: { ...item.card, song: 'bad\u0001text' } };
  expect(() => validateTemplate(text, invalid)).toThrow(new SvgTemplateError('invalidSvg'));
  const dynamicTag = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><{{song}} /></svg>';
  const valid = { ...item, card: { ...item.card, song: 'rect' } };
  expect(() => validateTemplate(dynamicTag, valid)).not.toThrow();
  expect(() => buildCardSvg(dynamicTag, valid)).not.toThrow();
});

test('supports local gradients and user-defined geometry', () => {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
    <defs><linearGradient id="paint"><stop offset="0" stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient></defs>
    <rect width="60" height="60" fill="url(#paint)" />
    <text x="4" y="10" fill="white">{{year}}</text>
  </svg>`;
  expect(buildCardSvg(source, item)).toContain('url(#paint)');
});

test.each(['0 0 0x40 60', '0,,0,1,1', '0 0 1e307 60', '0 0 1e-100 10'])(
  'rejects viewBox %s when the SVG renderer sees no usable dimensions',
  (viewBox) => {
    const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}"/>`;
    expect(() => validateTemplate(source, item)).toThrow(new SvgTemplateError('invalidSvg'));
    expect(() => buildCardSvg(source, item)).toThrow(new SvgTemplateError('invalidSvg'));
  },
);

test('accepts fractional and scientific notation in SVG viewBox coordinates', () => {
  expect(() =>
    validateTemplate('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1.5, 0, .1, 1e2"/>', item),
  ).not.toThrow();
});

test('keeps repeated QR graphics in the SVG namespace with a prefixed root', () => {
  const template = '<s:svg xmlns:s="http://www.w3.org/2000/svg" viewBox="0 0 1 1">{{qr}}{{qr}}</s:svg>';
  const svg = new DOMParser().parseFromString(buildCardSvg(template, item), 'image/svg+xml');
  expect(svg.getElementsByTagNameNS('http://www.w3.org/2000/svg', 'path')).toHaveLength(2);
});

test.each(['<!DOCTYPE svg>', '<!DOCTYPE svg [<!ENTITY song "title">]>'])('rejects declarations %s', (declaration) => {
  const source = declaration + '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"/>';
  expect(() => validateTemplate(source, item)).toThrow(new SvgTemplateError('invalidSvg'));
});

test('rejects deep malformed formulas as template errors', () => {
  const expression = '('.repeat(20_000) + 'year';
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text>{{= ${expression}}}</text></svg>`;
  expect(() => validateTemplate(source, item)).toThrow(new SvgTemplateError('invalidFormula'));
});
