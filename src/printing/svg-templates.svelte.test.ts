import { expect, test } from 'vitest';
import {
  buildCardSvg,
  defaultTemplates,
  SvgTemplateError,
} from './svg-templates';
import { templatePresets } from './template-presets';
import { evaluateFormula } from './formula';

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

test('evaluates editable SVG formulas and reports invalid expressions', () => {
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><rect fill="hsl({{= (year + cardNumber) % 360}}, 44%, 18%)" /></svg>';
  expect(buildCardSvg(source, item)).toContain('hsl(221, 44%, 18%)');
  expect(() =>
    buildCardSvg(source.replace('year + cardNumber', 'year / 0'), item),
  ).toThrow(new SvgTemplateError('invalidFormula'));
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
  ]) {
    expect(text).toContain(value);
  }
  const qr = new DOMParser().parseFromString(
    buildCardSvg(preset.templates.qr, item),
    'image/svg+xml',
  );
  expect(qr.querySelectorAll('rect').length).toBeGreaterThan(100);
});

test.each(templatePresets)(
  'uses per-card colors on the $id information face',
  (preset) => {
    for (const card of [
      item.card,
      { ...item.card, year: '1999' },
      { ...item.card, number: '00002' },
    ]) {
      const svg = buildCardSvg(preset.templates.information, { ...item, card });
      expect(svg).toContain(
        `hsl(${evaluateFormula('(year * 17 + cardNumber % 31) % 360', { year: Number(card.year), cardNumber: Number(card.number) })}, 44%, 18%)`,
      );
    }
    expect(
      buildCardSvg(preset.templates.qr, {
        ...item,
        card: { ...item.card, year: '1999' },
      }),
    ).toBe(buildCardSvg(preset.templates.qr, item));
  },
);

test.each([
  ['', ''],
  ['Unknown', 'custom-number'],
  ['<year> & "text"', '🎵'],
  ['9999999999999999999999999', '00000000000000000000001'],
])(
  'supports nonnumeric year %s and card number %s in color placeholders',
  (year, number) => {
    expect(() =>
      buildCardSvg(defaultTemplates.information, {
        ...item,
        card: { ...item.card, year, number },
      }),
    ).not.toThrow();
  },
);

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
    const [red = 0, green = 0, blue = 0] = context.getImageData(
      0,
      0,
      1,
      1,
    ).data;
    const linear = (channel: number) => {
      const value = channel / 255;
      return value <= 0.04045
        ? value / 12.92
        : ((value + 0.055) / 1.055) ** 2.4;
    };
    return (
      linear(red) * 0.2126 + linear(green) * 0.7152 + linear(blue) * 0.0722
    );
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
    const source = new DOMParser().parseFromString(
      preset.templates.information,
      'image/svg+xml',
    );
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
        expect(
          contrast,
          `${preset.id} text contrast on ${background}`,
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});

test('substitutes text as escaped data and supports both default faces', () => {
  const svg = buildCardSvg(defaultTemplates.information, item);
  const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
  expect(document.querySelector('script')).toBeNull();
  expect(document.documentElement.textContent).toContain(item.card.song);
  expect(document.documentElement.textContent).toContain('My game');
  const identifierTemplate =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{gameName}} / {{collectionName}} / {{collectionSku}} / {{cardNumber}} / {{spotifyId}}</text></svg>';
  expect(
    new DOMParser().parseFromString(
      buildCardSvg(identifierTemplate, item),
      'image/svg+xml',
    ).documentElement.textContent,
  ).toBe('My game / My collection / aaaa0008 / 00001 / track');
  const qr = buildCardSvg(defaultTemplates.qr, item);
  expect(
    new DOMParser()
      .parseFromString(qr, 'image/svg+xml')
      .querySelectorAll('rect').length,
  ).toBeGreaterThan(100);
});

test('keeps the original collection name when the game name is empty', () => {
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{gameName}}|{{collectionName}}</text></svg>';
  const svg = buildCardSvg(source, { ...item, gameName: '' });
  expect(
    new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement
      .textContent,
  ).toBe('|My collection');
});

test.each([
  '<script>alert(1)</script>',
  '<foreignObject><p>HTML</p></foreignObject>',
  '<image href="https://example.com/image.png" />',
  '<rect width="60" height="60" onclick="alert(1)" />',
  '<use href="https://example.com/external.svg#shape" />',
  '<rect fill="url(https://example.com/paint)" />',
  '<rect fill="u\\72l(https://example.com/paint)" />',
  '<style>@import "https://example.com/style.css";</style>',
  '<rect style="fill:red" />',
  '<?xml-stylesheet href="https://example.com/style.css"?>',
])('rejects active content and external resources in %s', (content) => {
  expect(() =>
    buildCardSvg(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">${content}</svg>`,
      item,
    ),
  ).toThrow(SvgTemplateError);
});

test('reports invalid SVG and unknown placeholders', () => {
  expect(() => buildCardSvg('<svg>', item)).toThrow(SvgTemplateError);
  expect(() =>
    buildCardSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 -60 60" />',
      item,
    ),
  ).toThrow(SvgTemplateError);
  expect(() =>
    buildCardSvg(
      defaultTemplates.information.replace('{{song}}', '{{missing}}'),
      item,
    ),
  ).toThrow(new SvgTemplateError('unknownPlaceholder', 'missing'));
});

test('supports local gradients and user-defined geometry', () => {
  const source = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
    <defs><linearGradient id="paint"><stop offset="0" stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient></defs>
    <rect width="60" height="60" fill="url(#paint)" />
    <text x="4" y="10" fill="white">{{year}}</text>
  </svg>`;
  expect(buildCardSvg(source, item)).toContain('url(#paint)');
});
