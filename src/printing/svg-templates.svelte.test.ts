import { expect, test } from 'vitest';
import {
  buildCardSvg,
  defaultTemplates,
  SvgTemplateError,
} from './svg-templates';
import { templatePresets } from './template-presets';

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
