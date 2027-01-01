import type { PrintableCard } from './layout';
import { cardRasterSize, defaultPrintSettings } from './layout';
import { buildCardSvg } from './svg-templates';

async function renderCardCanvas(
  item: PrintableCard,
  template: string,
  cardSize = defaultPrintSettings.cardSize,
  signal?: AbortSignal,
): Promise<HTMLCanvasElement> {
  signal?.throwIfAborted();
  const svg = buildCardSvg(template, item, cardSize);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  signal?.throwIfAborted();

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = cardRasterSize(cardSize);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);

  return canvas;
}

export async function renderCardFace(
  item: PrintableCard,
  template: string,
  cardSize = defaultPrintSettings.cardSize,
): Promise<string> {
  return (await renderCardCanvas(item, template, cardSize)).toDataURL('image/png');
}

export type PdfCardFace =
  | { readonly kind: 'png'; readonly data: string }
  | { readonly kind: 'rgb'; readonly data: Uint8Array<ArrayBuffer>; readonly width: number; readonly height: number };

export async function renderCardFaceForPdf(
  item: PrintableCard,
  template: string,
  cardSize = defaultPrintSettings.cardSize,
  signal?: AbortSignal,
): Promise<PdfCardFace> {
  const canvas = await renderCardCanvas(item, template, cardSize, signal);

  // Older browsers can retain the original PNG export path.
  if (typeof CompressionStream === 'undefined' || typeof Blob.prototype.stream !== 'function')
    return { kind: 'png', data: canvas.toDataURL('image/png') };

  let compression: CompressionStream;
  try {
    compression = new CompressionStream('deflate');
  } catch {
    return { kind: 'png', data: canvas.toDataURL('image/png') };
  }

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable');

  const { width, height } = canvas;
  const rgba = context.getImageData(0, 0, width, height).data;
  canvas.width = 0;
  // Pack RGB into the same allocation. Writes never overtake unread RGBA bytes.
  const rgb = new Uint8Array(rgba.buffer, rgba.byteOffset, width * height * 3);

  for (let source = 0, target = 0; source < rgba.length; source += 4) {
    rgb[target++] = rgba[source];
    rgb[target++] = rgba[source + 1];
    rgb[target++] = rgba[source + 2];
  }

  const stream = new Blob([rgb]).stream().pipeThrough(compression, { signal });
  const data = new Uint8Array(await new Response(stream).arrayBuffer());
  return { kind: 'rgb', data, width, height };
}
