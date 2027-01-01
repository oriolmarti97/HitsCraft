import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import {
  decodePDFRawStream,
  Duplex,
  PDFArray,
  PDFDocument,
  PDFImage,
  PDFPage,
  PDFRawStream,
  PrintScaling,
  rgb,
} from 'pdf-lib';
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

test.each(['long-edge', 'short-edge'] as const)(
  'prints aligned A4 sheets including the partial last sheet (%s)',
  async (duplexMode) => {
    const items = Array.from({ length: 13 }, (_, index) => cards[index % cards.length]);
    const pdf = await PDFDocument.load(
      await generateCardPdf(items, defaultTemplatePreset.templates, { ...defaultPrintSettings, duplexMode }),
    );
    const prefs = pdf.catalog.getViewerPreferences();
    expect(prefs?.getPrintScaling()).toBe(PrintScaling.None);
    expect(prefs?.getDuplex()).toBe(
      duplexMode === 'long-edge' ? Duplex.DuplexFlipLongEdge : Duplex.DuplexFlipShortEdge,
    );
    expect(pdf.getPageCount()).toBe(4);
    const mm = (points: number) => (points * 25.4) / 72;
    for (const [index, page] of pdf.getPages().entries()) {
      expect(mm(page.getWidth())).toBeCloseTo(210, 8);
      expect(mm(page.getHeight())).toBeCloseTo(297, 8);
      const contents = page.node.Contents();
      if (!(contents instanceof PDFArray)) throw new Error('Missing PDF contents');
      const stream = contents.lookup(0, PDFRawStream);
      const operators = new TextDecoder().decode(decodePDFRawStream(stream).decode());
      // pdf-lib's PNG path also emits identity matrices for zero rotation and skew.
      const matrices = operators.split('\n').filter((line) => line.endsWith(' cm') && line !== '1 0 0 1 0 0 cm');
      const translations = matrices
        .filter((line) => line.startsWith('1 0 0 1 '))
        .map((line) => line.split(' ').slice(4, 6));
      expect(translations).toHaveLength(index < 2 ? 12 : 1);
      const scales = matrices.filter((line) => line.endsWith(' 0 0 cm')).map((line) => line.split(' '));
      expect(scales).toHaveLength(translations.length);
      for (const [slot, [x, y]] of translations.entries()) {
        const back = index % 2 === 1;
        const column = slot % 3;
        const row = Math.floor(slot / 3);
        expect(mm(Number(x))).toBeCloseTo(15 + (back && duplexMode === 'long-edge' ? 2 - column : column) * 60, 8);
        expect(mm(Number(y))).toBeCloseTo(28.5 + (back && duplexMode === 'short-edge' ? row : 3 - row) * 60, 8);
        expect(mm(Number(scales[slot][0]))).toBeCloseTo(60, 8);
        expect(mm(Number(scales[slot][3]))).toBeCloseTo(60, 8);
      }
      expect(operators.match(/^S$/gm)).toHaveLength(index < 2 ? 9 : 4);
      if (index < 2) {
        const cuts = operators
          .split('\n')
          .filter((line) => line.endsWith(' l'))
          .map((line) =>
            line
              .split(' ')
              .slice(0, 2)
              .map((value) => mm(Number(value))),
          );
        const vertical = cuts.filter(([, y]) => Math.abs(y - 297) < 1e-8).map(([x]) => x);
        const horizontal = cuts.filter(([x]) => Math.abs(x - 210) < 1e-8).map(([, y]) => y);
        const at = (value: number) => expect.closeTo(value, 8);
        expect(vertical.sort((a, b) => a - b)).toEqual([15, 75, 135, 195].map(at));
        expect(horizontal.sort((a, b) => a - b)).toEqual([28.5, 88.5, 148.5, 208.5, 268.5].map(at));
      }
    }
  },
);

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

  const expectedLines = gap === 0 ? 5 : 6;
  expect([...operations.values()]).toEqual([
    ['image', 'image', ...Array(expectedLines).fill('border')],
    ['image', 'image', ...Array(expectedLines).fill('border')],
  ]);
  for (const page of operations.keys()) {
    const strokes = lines.mock.calls.filter((_, i) => lines.mock.contexts[i] === page);
    expect(new Set(strokes.map(([line]) => JSON.stringify(line.start))).size).toBe(expectedLines);
  }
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

test('discards the completed bytes if cancellation occurs during serialization', async () => {
  const controller = new AbortController();
  const save = PDFDocument.prototype.save;
  vi.spyOn(PDFDocument.prototype, 'save').mockImplementationOnce(async function (this: PDFDocument) {
    const bytes = await save.call(this);
    controller.abort();
    return bytes;
  });
  await expect(generateCardPdf(cards, undefined, undefined, controller.signal)).rejects.toMatchObject({
    name: 'AbortError',
  });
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
