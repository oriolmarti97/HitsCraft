import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PDFDocument, PDFImage, PDFPage, rgb } from 'pdf-lib';
import { generateCardPdf } from './pdf';
import { renderCardFaceForPdf } from './template';
import {
  cardPosition,
  createPrintLayout,
  defaultPrintSettings,
  millimetersToPoints as pt,
  type PrintableCard,
} from './layout';
import { defaultTemplatePreset } from './template-presets';

vi.mock('./template', () => ({ renderCardFaceForPdf: vi.fn() }));

const png =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9ZlWQAAAAASUVORK5CYII=';
const cards: readonly PrintableCard[] = [1, 2].map((number) => ({
  card: {
    number: String(number),
    spotifyId: '',
    song: `Song ${number}`,
    author: 'Artist',
    year: '2000',
  },
  collection: { name: 'Collection', sku: 'set' },
}));

beforeEach(() => {
  vi.mocked(renderCardFaceForPdf).mockReset().mockResolvedValue({ kind: 'png', data: png });
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('creates a PDF when its signal is not aborted', async () => {
  const controller = new AbortController();
  const bytes = await generateCardPdf(cards, defaultTemplatePreset.templates, defaultPrintSettings, controller.signal);
  const pdf = await PDFDocument.load(bytes);
  expect(pdf.getPageCount()).toBe(2);
  expect(renderCardFaceForPdf).toHaveBeenCalledTimes(4);
});

test('embeds each face before rendering the next one', async () => {
  const originalEmbed = PDFImage.prototype.embed;
  let completedEmbeds = 0;
  const embedsBeforeRender: number[] = [];
  vi.spyOn(PDFImage.prototype, 'embed').mockImplementation(async function (this: PDFImage) {
    await originalEmbed.call(this);
    completedEmbeds++;
  });

  vi.mocked(renderCardFaceForPdf).mockImplementation(async () => {
    embedsBeforeRender.push(completedEmbeds);
    return { kind: 'png', data: png };
  });

  await generateCardPdf(cards);

  expect(embedsBeforeRender).toEqual([0, 1, 2, 3]);
});

test('stops before rendering the next face when cancelled while embedding', async () => {
  const controller = new AbortController();
  const originalEmbed = PDFImage.prototype.embed;
  vi.spyOn(PDFImage.prototype, 'embed').mockImplementation(async function (this: PDFImage) {
    await originalEmbed.call(this);
    controller.abort();
  });

  const save = vi.spyOn(PDFDocument.prototype, 'save');

  await expect(
    generateCardPdf(cards, defaultTemplatePreset.templates, defaultPrintSettings, controller.signal),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(renderCardFaceForPdf).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
});

test('discards a face when cancellation occurs while it is being prepared', async () => {
  const controller = new AbortController();
  let finish: (() => void) | undefined;
  vi.mocked(renderCardFaceForPdf).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = () => resolve({ kind: 'png', data: png });
      }),
  );

  const save = vi.spyOn(PDFDocument.prototype, 'save');
  const result = generateCardPdf(cards, defaultTemplatePreset.templates, defaultPrintSettings, controller.signal);

  while (!finish) await new Promise<void>((resolve) => setTimeout(resolve, 0));
  controller.abort();
  finish();

  await expect(result).rejects.toMatchObject({ name: 'AbortError' });
  expect(renderCardFaceForPdf).toHaveBeenCalledTimes(1);
  expect(save).not.toHaveBeenCalled();
});

test.each([0, 6])('draws extended light cutting lines with a %i mm gap', async (gap) => {
  const operations = new Map<PDFPage, string[]>();
  const image = PDFPage.prototype.drawImage;
  const line = PDFPage.prototype.drawLine;
  vi.spyOn(PDFPage.prototype, 'drawImage').mockImplementation(function (this: PDFPage, ...args) {
    operations.set(this, [...(operations.get(this) ?? []), 'image']);
    return image.apply(this, args);
  });
  const lines = vi.spyOn(PDFPage.prototype, 'drawLine').mockImplementation(function (this: PDFPage, ...args) {
    operations.set(this, [...(operations.get(this) ?? []), 'border']);
    return line.apply(this, args);
  });

  await generateCardPdf(cards, defaultTemplatePreset.templates, {
    ...defaultPrintSettings,
    cardGap: gap,
  });

  expect([...operations.values()]).toEqual([
    ['image', 'image', ...Array(8).fill('border')],
    ['image', 'image', ...Array(8).fill('border')],
  ]);
  const layout = createPrintLayout(60, gap);
  expect(layout).not.toBeNull();
  if (!layout) throw new Error('Invalid test layout');
  const position = cardPosition(0, 'information', layout, 'long-edge');
  expect(lines.mock.calls[0][0]).toEqual({
    start: { x: 0, y: pt(layout.paperHeight - position.y) },
    end: { x: pt(layout.paperWidth), y: pt(layout.paperHeight - position.y) },
    thickness: 0.3,
    color: rgb(0.8, 0.8, 0.8),
  });
  expect(lines.mock.calls[2][0]).toEqual({
    start: { x: pt(position.x), y: 0 },
    end: { x: pt(position.x), y: pt(layout.paperHeight) },
    thickness: 0.3,
    color: rgb(0.8, 0.8, 0.8),
  });
});

test('does not start rendering when already aborted', async () => {
  const controller = new AbortController();
  controller.abort();
  const create = vi.spyOn(PDFDocument, 'create');
  await expect(
    generateCardPdf(cards, defaultTemplatePreset.templates, defaultPrintSettings, controller.signal),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(create).not.toHaveBeenCalled();
  expect(renderCardFaceForPdf).not.toHaveBeenCalled();
});

test.each([1, 2, 3])('stops after rendering face %i when cancelled and never saves a partial PDF', async (cancelAt) => {
  const controller = new AbortController();
  const save = vi.spyOn(PDFDocument.prototype, 'save');
  vi.mocked(renderCardFaceForPdf).mockImplementation(async () => {
    if (vi.mocked(renderCardFaceForPdf).mock.calls.length === cancelAt) controller.abort();
    return { kind: 'png', data: png };
  });
  await expect(
    generateCardPdf(cards, defaultTemplatePreset.templates, defaultPrintSettings, controller.signal),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(renderCardFaceForPdf).toHaveBeenCalledTimes(cancelAt);
  expect(save).not.toHaveBeenCalled();
});

test('processes a queued cancellation before starting the next card on the same sheet', async () => {
  const controller = new AbortController();
  const save = vi.spyOn(PDFDocument.prototype, 'save');
  vi.mocked(renderCardFaceForPdf).mockImplementation(async () => {
    if (vi.mocked(renderCardFaceForPdf).mock.calls.length === 2) {
      setTimeout(() => controller.abort(), 0);
    }
    return { kind: 'png', data: png };
  });
  await expect(
    generateCardPdf(cards, defaultTemplatePreset.templates, defaultPrintSettings, controller.signal),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(renderCardFaceForPdf).toHaveBeenCalledTimes(2);
  expect(save).not.toHaveBeenCalled();
});

test.each([
  { failAt: 1, position: 1, face: 'information' },
  { failAt: 2, position: 1, face: 'qr' },
  { failAt: 3, position: 2, face: 'information' },
])('attaches card and face context to a rendering failure at face $failAt', async ({ failAt, position, face }) => {
  const failure = new Error('Image decoding failed');
  const save = vi.spyOn(PDFDocument.prototype, 'save');
  vi.mocked(renderCardFaceForPdf).mockImplementation(async () => {
    if (vi.mocked(renderCardFaceForPdf).mock.calls.length === failAt) throw failure;
    return { kind: 'png', data: png };
  });
  await expect(generateCardPdf(cards)).rejects.toMatchObject({
    name: 'CardExportError',
    item: cards[position - 1],
    position,
    face,
    cause: failure,
  });
  expect(save).not.toHaveBeenCalled();
});
