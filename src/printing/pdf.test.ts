import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { generateCardPdf } from './pdf';
import { renderCardFace } from './template';
import { defaultPrintSettings, type PrintableCard } from './layout';
import { defaultTemplatePreset } from './template-presets';

vi.mock('./template', () => ({ renderCardFace: vi.fn() }));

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
  vi.mocked(renderCardFace).mockReset().mockResolvedValue(png);
});

afterEach(() => {
  vi.restoreAllMocks();
});

test('creates a PDF when its signal is not aborted', async () => {
  const controller = new AbortController();
  const bytes = await generateCardPdf(
    cards,
    defaultTemplatePreset.templates,
    defaultPrintSettings,
    controller.signal,
  );
  const pdf = await PDFDocument.load(bytes);
  expect(pdf.getPageCount()).toBe(2);
  expect(renderCardFace).toHaveBeenCalledTimes(4);
});

test('does not start rendering when already aborted', async () => {
  const controller = new AbortController();
  controller.abort();
  const create = vi.spyOn(PDFDocument, 'create');
  await expect(
    generateCardPdf(
      cards,
      defaultTemplatePreset.templates,
      defaultPrintSettings,
      controller.signal,
    ),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(create).not.toHaveBeenCalled();
  expect(renderCardFace).not.toHaveBeenCalled();
});

test.each([1, 2, 3])(
  'stops after rendering face %i when cancelled and never saves a partial PDF',
  async (cancelAt) => {
    const controller = new AbortController();
    const save = vi.spyOn(PDFDocument.prototype, 'save');
    vi.mocked(renderCardFace).mockImplementation(async () => {
      if (vi.mocked(renderCardFace).mock.calls.length === cancelAt)
        controller.abort();
      return png;
    });
    await expect(
      generateCardPdf(
        cards,
        defaultTemplatePreset.templates,
        defaultPrintSettings,
        controller.signal,
      ),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(renderCardFace).toHaveBeenCalledTimes(cancelAt);
    expect(save).not.toHaveBeenCalled();
  },
);

test('processes a queued cancellation before starting the next card on the same sheet', async () => {
  const controller = new AbortController();
  const save = vi.spyOn(PDFDocument.prototype, 'save');
  vi.mocked(renderCardFace).mockImplementation(async () => {
    if (vi.mocked(renderCardFace).mock.calls.length === 2) {
      setTimeout(() => controller.abort(), 0);
    }
    return png;
  });
  await expect(
    generateCardPdf(
      cards,
      defaultTemplatePreset.templates,
      defaultPrintSettings,
      controller.signal,
    ),
  ).rejects.toMatchObject({ name: 'AbortError' });
  expect(renderCardFace).toHaveBeenCalledTimes(2);
  expect(save).not.toHaveBeenCalled();
});

test.each([
  { failAt: 1, position: 1, face: 'information' },
  { failAt: 2, position: 1, face: 'qr' },
  { failAt: 3, position: 2, face: 'information' },
])(
  'attaches card and face context to a rendering failure at face $failAt',
  async ({ failAt, position, face }) => {
    const failure = new Error('Image decoding failed');
    const save = vi.spyOn(PDFDocument.prototype, 'save');
    vi.mocked(renderCardFace).mockImplementation(async () => {
      if (vi.mocked(renderCardFace).mock.calls.length === failAt) throw failure;
      return png;
    });
    await expect(generateCardPdf(cards)).rejects.toMatchObject({
      name: 'CardExportError',
      item: cards[position - 1],
      position,
      face,
      cause: failure,
    });
    expect(save).not.toHaveBeenCalled();
  },
);
