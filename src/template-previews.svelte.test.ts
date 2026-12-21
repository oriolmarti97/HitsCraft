import { expect, test } from 'vitest';
import { previewCards, templateErrorMessage } from './template-previews';
import { defaultTemplatePreset } from './printing/template-presets';
import { CardExportError } from './printing/card-export-error';
import { SvgTemplateError } from './printing/svg-templates';
import type { PrintableCard } from './printing/layout';

const cards: readonly PrintableCard[] = ['2025', '0'].map((year, index) => ({
  card: {
    number: '00001',
    spotifyId: '',
    song: `Song ${index + 1}`,
    author: 'Artist',
    year,
  },
  collection: { name: `Collection ${index + 1}`, sku: `set-${index + 1}` },
}));

function secondCard(): PrintableCard {
  const card = cards[1];
  if (!card) throw new Error('Second card fixture is missing');
  return card;
}

test('validates both faces of every card and identifies a formula failure on a later card', () => {
  const result = previewCards(
    {
      ...defaultTemplatePreset.templates,
      information:
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{= 1 / year}}</text></svg>',
    },
    cards,
  );
  expect(result.cards[0]?.faces.information.ok).toBe(true);
  expect(result.cards[1]?.faces.information.ok).toBe(false);
  expect(result.issues).toEqual([
    {
      item: secondCard(),
      position: 2,
      face: 'information',
      error: expect.stringContaining('Invalid formula'),
    },
  ]);
});

test.each([
  {
    name: 'SKU',
    item: { ...secondCard(), collection: { name: 'Collection 2', sku: ' ' } },
    message: 'The collection SKU is empty',
  },
  {
    name: 'card number',
    item: { ...secondCard(), card: { ...secondCard().card, number: '' } },
    message: 'The card number is empty',
  },
  {
    name: 'locale',
    item: { ...secondCard(), qrLocale: '..' },
    message: 'Enter a valid QR URL locale',
  },
  {
    name: 'unencodable identifier',
    item: { ...secondCard(), card: { ...secondCard().card, number: '\ud800' } },
    message: 'cannot be encoded',
  },
])(
  'reports an invalid later $name with QR face context',
  ({ item, message }) => {
    const first = cards[0];
    if (!first) throw new Error('First card fixture is missing');
    const result = previewCards(defaultTemplatePreset.templates, [first, item]);
    expect(result.issues).toEqual([
      {
        item,
        position: 2,
        face: 'qr',
        error: expect.stringContaining(message),
      },
    ]);
  },
);

test('checks required QR identifiers even when the edited QR face omits its placeholder', () => {
  const item = { ...secondCard(), card: { ...secondCard().card, number: '' } };
  const result = previewCards(
    {
      ...defaultTemplatePreset.templates,
      qr: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" />',
    },
    [item],
  );
  expect(result.issues[0]?.error).toContain('The card number is empty');
});

test('reports unknown placeholders for each affected card and face', () => {
  const result = previewCards(
    {
      ...defaultTemplatePreset.templates,
      qr: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{unknown}}</text></svg>',
    },
    cards,
  );
  expect(result.issues).toHaveLength(2);
  for (const issue of result.issues) {
    expect(issue.face).toBe('qr');
    expect(issue.error).toContain('Unknown template placeholder: unknown');
  }
});

test('handles empty export selections without inventing a preview', () => {
  expect(previewCards(defaultTemplatePreset.templates, [])).toEqual({
    cards: [],
    issues: [],
  });
});

test('describes image rendering failures with collection, number, face, and position', () => {
  const message = templateErrorMessage(
    new CardExportError(
      secondCard(),
      2,
      'qr',
      new DOMException('Decoding failed', 'EncodingError'),
    ),
  );
  expect(message).toContain('Collection 2 (set-2)');
  expect(message).toContain('Card "00001"');
  expect(message).toContain('QR face');
  expect(message).toContain('Position 2');
  expect(message).toContain('Could not render this face as an image');
});

test('preserves the specific template error in a contextual generation failure', () => {
  expect(
    templateErrorMessage(
      new CardExportError(
        secondCard(),
        2,
        'information',
        new SvgTemplateError('invalidFormula'),
      ),
    ),
  ).toContain('Invalid formula');
});
