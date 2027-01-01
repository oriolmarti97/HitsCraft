import { expect, test, vi } from 'vitest';
import QRCode from 'qrcode';
import {
  createCardTemplateValidation,
  previewTemplate,
  validateCardIdentifiers,
  validateQrCapacity,
  templateErrorMessage,
} from './template-previews';
import { defaultTemplatePreset } from './printing/template-presets';
import { CardExportError } from './printing/card-export-error';
import { SvgTemplateError, validateTemplate, type CardTemplates } from './printing/svg-templates';
import type { PrintableCard } from './printing/layout';
import { hitsterCardUrl } from './printing/layout';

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

function prepare(template: string, items: readonly PrintableCard[], face: keyof CardTemplates) {
  const preparation = createCardTemplateValidation(template, items, face);
  while (!preparation.prepareNext(1)) {
    /* Process the next batch. */
  }
  return preparation.finish();
}

function validateCardTemplates(templates: CardTemplates, items: readonly PrintableCard[]) {
  return (['information', 'qr'] as const).flatMap((face) => {
    const prepared = prepare(templates[face], items, face);
    const gameName = items[0]?.gameName ?? '';
    return [...prepared.immediate(gameName), ...prepared.dependentChunk(gameName, 0, prepared.dependentCount)];
  });
}

test.each([
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{gameName}}</text></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text data-label="{{gameName}}">{{song}}</text></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {{gameName}} 60" />',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><{{gameName}} /></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><!--{{gameName}}--></svg>',
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><![CDATA[{{gameName}}]]></svg>',
])('prepared validation matches direct validation for editable game names', (template) => {
  const prepared = prepare(template, cards, 'information');
  for (const gameName of ['', '60', '0', 'rect', '--', ']]>', '<&"', '\u0000', '\ud800']) {
    const namedCards = cards.map((item) => ({ ...item, gameName }));
    const direct = namedCards.flatMap((item, index) => {
      try {
        validateTemplate(template, item);
        return [];
      } catch (error) {
        return [{ position: index + 1, error: templateErrorMessage(error) }];
      }
    });
    expect(
      [...prepared.immediate(gameName), ...prepared.dependentChunk(gameName, 0, prepared.dependentCount)]
        .sort((a, b) => a.position - b.position)
        .map(({ position, error }) => ({ position, error })),
    ).toEqual(direct.map(({ position, error }) => ({ position, error })));
  }
});

function secondCard(): PrintableCard {
  const card = cards[1];
  if (!card) throw new Error('Second card fixture is missing');
  return card;
}

test('validates both faces of every card and identifies a formula failure on a later card', () => {
  const issues = validateCardTemplates(
    {
      ...defaultTemplatePreset.templates,
      information: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{= 1 / year}}</text></svg>',
    },
    cards,
  );
  expect(issues).toEqual([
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
    name: 'unencodable identifier',
    item: { ...secondCard(), card: { ...secondCard().card, number: '\ud800' } },
    message: 'cannot be encoded',
  },
])('reports an invalid later $name with QR face context', ({ item, message }) => {
  const first = cards[0];
  if (!first) throw new Error('First card fixture is missing');
  const issues = validateCardIdentifiers([first, item]);
  expect(issues).toEqual([
    {
      item,
      position: 2,
      face: 'qr',
      error: expect.stringContaining(message),
    },
  ]);
});

test('checks QR identifiers independently of the QR template', () => {
  const item = { ...secondCard(), card: { ...secondCard().card, number: '' } };
  expect(validateCardIdentifiers([item])[0]?.error).toContain('The card number is empty');
});

test('checks QR capacity using the selected locale without encoding ordinary URLs', () => {
  const createQr = vi.spyOn(QRCode, 'create');
  try {
    const item = secondCard();
    const baseLength = hitsterCardUrl(item.collection.sku, item.card.number, 'a').length - 1;
    const safeLocale = 'a'.repeat(2331 - baseLength);
    expect(validateQrCapacity(defaultTemplatePreset.templates, [item], safeLocale)).toEqual([]);
    expect(createQr).not.toHaveBeenCalled();

    const longLocale = 'a'.repeat(2400);
    expect(validateQrCapacity(defaultTemplatePreset.templates, [item], longLocale)).toEqual([
      {
        item,
        position: 1,
        face: 'qr',
        error: expect.stringContaining('too long'),
      },
    ]);
    expect(createQr).toHaveBeenCalled();
  } finally {
    createQr.mockRestore();
  }
});

test('accepts long mixed-mode QR URLs and checks every face that uses QR', () => {
  const item = {
    ...secondCard(),
    card: { ...secondCard().card, number: '1'.repeat(2600) },
  };
  expect(validateQrCapacity(defaultTemplatePreset.templates, [item], 'en')).toEqual([]);

  const oversized = {
    ...item,
    card: { ...item.card, number: 'a'.repeat(2400) },
  };
  const usesQr = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">{{qr}}</svg>';
  expect(validateQrCapacity({ information: usesQr, qr: usesQr }, [oversized], 'en').map(({ face }) => face)).toEqual([
    'information',
    'qr',
  ]);
  expect(validateQrCapacity({ information: '<svg />', qr: '<svg />' }, [oversized], 'en')).toEqual([]);
});

test('validates formulas on both faces without generating a QR image', () => {
  const issues = validateCardTemplates(
    {
      information: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{= 1 / year}}</text></svg>',
      qr: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{= 1 / year}}</text>{{qr}}</svg>',
    },
    cards,
  );
  expect(issues.map(({ position, face }) => ({ position, face }))).toEqual([
    { position: 2, face: 'information' },
    { position: 2, face: 'qr' },
  ]);
});

test('validates each card without generating QR codes', () => {
  const createQr = vi.spyOn(QRCode, 'create');
  try {
    const manyCards = Array.from({ length: 20 }, () => cards[0]).filter(
      (card): card is PrintableCard => card !== undefined,
    );
    expect(validateCardTemplates(defaultTemplatePreset.templates, manyCards)).toEqual([]);
    expect(createQr).not.toHaveBeenCalled();
  } finally {
    createQr.mockRestore();
  }
});

test('reports invalid identifiers on both faces when the information face uses QR', () => {
  const item = { ...secondCard(), card: { ...secondCard().card, number: '' } };
  const templates = {
    ...defaultTemplatePreset.templates,
    information: '<svg>{{qr}}</svg>',
  };
  expect(validateCardIdentifiers([item], templates).map(({ face }) => face)).toEqual(['information', 'qr']);
});

test('reports unknown placeholders for each affected card and face', () => {
  const result = validateCardTemplates(
    {
      ...defaultTemplatePreset.templates,
      qr: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{unknown}}</text></svg>',
    },
    cards,
  );
  expect(result).toHaveLength(2);
  for (const issue of result) {
    expect(issue.face).toBe('qr');
    expect(issue.error).toContain('Unknown template placeholder: unknown');
  }
});

test('handles empty export selections without inventing a preview', () => {
  expect(validateCardTemplates(defaultTemplatePreset.templates, [])).toEqual([]);
  expect(validateCardIdentifiers([])).toEqual([]);
});

test('describes image rendering failures with collection, number, face, and position', () => {
  const message = templateErrorMessage(
    new CardExportError(secondCard(), 2, 'qr', new DOMException('Decoding failed', 'EncodingError')),
  );
  expect(message).toContain('Collection 2 (set-2)');
  expect(message).toContain('Card "00001"');
  expect(message).toContain('QR face');
  expect(message).toContain('Position 2');
  expect(message).toContain('Could not render this face as an image');
});

test('preserves the specific template error in a contextual generation failure', () => {
  expect(
    templateErrorMessage(new CardExportError(secondCard(), 2, 'information', new SvgTemplateError('invalidFormula'))),
  ).toContain('Invalid formula');
});

test('rejects oversized URLs before building a QR encoding graph', () => {
  const item = { ...secondCard(), card: { ...secondCard().card, number: '1a'.repeat(3000) } };
  const createQr = vi.spyOn(QRCode, 'create');
  try {
    expect(validateQrCapacity(defaultTemplatePreset.templates, [item], 'es')[0]?.error).toContain('too long');
    expect(previewTemplate(defaultTemplatePreset.templates.qr, item)).toEqual({
      ok: false,
      error: expect.stringContaining('too long'),
    });
    expect(createQr).not.toHaveBeenCalled();
  } finally {
    createQr.mockRestore();
  }
});

test.each([
  '<text>{{song}}</text><text>{{gameName}}</text>',
  '<text data-content="{{song}} · {{year}}">{{gameName}}</text>',
  '<text>{{song}}></text><!--{{gameName}}-->',
  '<text><![CDATA[{{song}}]]></text><text>{{gameName}}</text>',
  '<text>&#57344;</text><!--{{song}}--><text>{{gameName}}</text>',
  '<g xmlns="{{song}}"><text>{{gameName}}</text></g>',
  '<{{song}}/><text>{{gameName}}</text>',
  '<text>{{= 1 / (1 / year)}}</text><text>{{gameName}}</text>',
])('prepared and direct validation agree for different cards in %s', (body) => {
  const template = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1">${body}</svg>`;
  const items = ['rect', '', '🐀', '--', ']]', 'a & b', '\ue000', '\u0001', '\ud800'].map((song, i) => ({
    ...secondCard(),
    card: { ...secondCard().card, song, year: String(i) },
  }));
  const prepared = prepare(template, items, 'information');
  for (const gameName of ['Game', '--', '\u0001']) {
    const expected = items.map((item) => {
      try {
        validateTemplate(template, { ...item, gameName });
        return undefined;
      } catch (error) {
        return templateErrorMessage(error);
      }
    });
    const issues = [...prepared.immediate(gameName), ...prepared.dependentChunk(gameName, 0, items.length)];
    expect(items.map((_, i) => issues.find((issue) => issue.position === i + 1)?.error)).toEqual(expected);
  }
});
