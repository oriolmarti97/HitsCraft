import { afterEach, expect, test, vi } from 'vitest';
import { decodePDFRawStream, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';
import { defaultTemplatePreset } from './template-presets';
import { generateCardPdf } from './pdf';
import { renderCardFace, renderCardFaceForPdf } from './template';

const item = {
  card: {
    number: '00001',
    spotifyId: 'track',
    song: 'A long song title & é across several words',
    author: 'An artist with a long name',
    year: '2020',
  },
  collection: { name: 'My collection', sku: 'aaaa0008' },
  gameName: 'My game',
};

const transparentTemplate = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
  <rect x="5" y="5" width="40" height="40" fill="#125ac8" opacity="0.35"/>
  <circle cx="30" cy="30" r="10" fill="#fa5130" opacity="0.6"/>
  <foreignObject x="3" y="40" width="54" height="15"><div xmlns="http://www.w3.org/1999/xhtml" style="font: 4px sans-serif; color: black">{{song}}</div></foreignObject>
</svg>`;

async function pngPixels(data: string): Promise<ImageData> {
  const image = new Image();
  image.src = data;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable');

  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('cancellation during image decoding skips rasterization and compression', async () => {
  const controller = new AbortController();
  const decode = HTMLImageElement.prototype.decode;
  vi.spyOn(HTMLImageElement.prototype, 'decode').mockImplementationOnce(async function (this: HTMLImageElement) {
    await decode.call(this);
    controller.abort();
  });
  const draw = vi.spyOn(CanvasRenderingContext2D.prototype, 'drawImage');
  await expect(generateCardPdf([item], undefined, undefined, controller.signal)).rejects.toMatchObject({
    name: 'AbortError',
  });
  expect(draw).not.toHaveBeenCalled();
});

test.each([
  ['information with wrapped text', defaultTemplatePreset.templates.information],
  ['QR code', defaultTemplatePreset.templates.qr],
  ['custom transparency and HTML', transparentTemplate],
])('preserves every rendered pixel of %s in the compressed PDF image', async (_name, template) => {
  const expected = await pngPixels(await renderCardFace(item, template));
  const result = await renderCardFaceForPdf(item, template);
  expect(result.kind).toBe('rgb');
  if (result.kind !== 'rgb') throw new Error('Native compression is unavailable');
  expect([result.width, result.height]).toEqual([expected.width, expected.height]);

  const bytes = await new Response(
    new Blob([result.data]).stream().pipeThrough(new DecompressionStream('deflate')),
  ).arrayBuffer();
  const rgb = new Uint8Array(bytes);
  expect(rgb.length).toBe(expected.width * expected.height * 3);

  const rgba = expected.data;
  let differences = 0;

  for (let pixel = 0; pixel < rgb.length / 3; pixel++) {
    const source = pixel * 4;
    const destination = pixel * 3;
    if (
      rgba[source] !== rgb[destination] ||
      rgba[source + 1] !== rgb[destination + 1] ||
      rgba[source + 2] !== rgb[destination + 2] ||
      rgba[source + 3] !== 255
    )
      differences++;
  }

  expect(differences).toBe(0);
});

test('uses PNG when native compression is unavailable', async () => {
  vi.stubGlobal('CompressionStream', undefined);
  const result = await renderCardFaceForPdf(item, transparentTemplate);
  expect(result.kind).toBe('png');
  if (result.kind !== 'png') throw new Error('Expected PNG fallback');

  const [expected, actual] = await Promise.all([
    pngPixels(await renderCardFace(item, transparentTemplate)),
    pngPixels(result.data),
  ]);
  expect(actual.width).toBe(expected.width);
  expect(actual.height).toBe(expected.height);
  expect(actual.data).toEqual(expected.data);
});

test.each(['native', 'fallback'])('preserves both card faces in the final PDF with %s encoding', async (mode) => {
  const templates = {
    information: transparentTemplate,
    qr: defaultTemplatePreset.templates.qr,
  };

  const expected = await Promise.all([
    pngPixels(await renderCardFace(item, templates.information)),
    pngPixels(await renderCardFace(item, templates.qr)),
  ]);
  if (mode === 'fallback') vi.stubGlobal('CompressionStream', undefined);

  const bytes = await generateCardPdf([item], templates);
  const document = await PDFDocument.load(bytes);
  expect(document.getPageCount()).toBe(2);

  for (const [index, page] of document.getPages().entries()) {
    const reference = expected[index];
    if (!reference) throw new Error('Missing reference image');

    const resources = page.node.Resources();
    if (!resources) throw new Error('Missing PDF resources');

    const images = resources.lookup(PDFName.of('XObject'), PDFDict);
    expect(images.keys()).toHaveLength(1);
    const key = images.keys()[0];
    if (!key) throw new Error('Missing PDF image');
    const image = images.lookup(key);
    if (!(image instanceof PDFRawStream)) throw new Error('Expected PDF image stream');

    expect(image.dict.lookup(PDFName.of('Width'), PDFNumber).asNumber()).toBe(reference.width);
    expect(image.dict.lookup(PDFName.of('Height'), PDFNumber).asNumber()).toBe(reference.height);
    expect(image.dict.lookup(PDFName.of('ColorSpace'), PDFName).asString()).toBe('/DeviceRGB');

    const rgb = decodePDFRawStream(image).decode();
    expect(rgb.length).toBe(reference.width * reference.height * 3);
    let differences = 0;

    for (let pixel = 0; pixel < rgb.length / 3; pixel++) {
      const source = pixel * 4;
      const destination = pixel * 3;
      if (
        reference.data[source] !== rgb[destination] ||
        reference.data[source + 1] !== rgb[destination + 1] ||
        reference.data[source + 2] !== rgb[destination + 2] ||
        reference.data[source + 3] !== 255
      )
        differences++;
    }

    expect(differences).toBe(0);
  }
});

test('uses PNG when the browser cannot construct deflate compression', async () => {
  vi.stubGlobal(
    'CompressionStream',
    class {
      constructor() {
        throw new Error('Unsupported compression format');
      }
    },
  );

  const result = await renderCardFaceForPdf(item, transparentTemplate);
  expect(result.kind).toBe('png');
  if (result.kind !== 'png') throw new Error('Expected PNG fallback');

  const [expected, actual] = await Promise.all([
    pngPixels(await renderCardFace(item, transparentTemplate)),
    pngPixels(result.data),
  ]);
  expect(actual.width).toBe(expected.width);
  expect(actual.height).toBe(expected.height);
  expect(actual.data).toEqual(expected.data);
});
