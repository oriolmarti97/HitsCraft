import {
  Duplex,
  PDFDocument,
  PrintScaling,
  drawObject,
  popGraphicsState,
  pushGraphicsState,
  rgb,
  scale,
  translate,
  type PDFImage,
  type PDFPage,
  type PDFRef,
} from 'pdf-lib';
import {
  cardPosition,
  createPrintLayout,
  defaultPrintSettings,
  millimetersToPoints as pt,
  type PrintLayout,
  type PrintSettings,
  type PrintableCard,
} from './layout';
import { renderCardFaceForPdf } from './template';
import type { CardTemplates } from './svg-templates';
import { defaultTemplatePreset } from './template-presets';
import { CardExportError } from './card-export-error';

function drawCutBorders(
  page: PDFPage,
  face: keyof CardTemplates,
  count: number,
  layout: PrintLayout,
  mode: PrintSettings['duplexMode'],
) {
  const { columns, cardGap, cardSize, paperHeight, paperWidth } = layout;
  const style = { thickness: 0.3, color: rgb(0.8, 0.8, 0.8) };

  // Each cut spans the sheet. Use only occupied rows and columns, skipping
  // shared edges on gapless grids in the physical direction of each face.
  for (let slot = 0; slot < count; slot += columns) {
    const top = paperHeight - cardPosition(slot, face, layout, mode).y;
    const bottom = top - cardSize;
    const shared = face === 'qr' && mode === 'short-edge' ? bottom : top;
    for (const edge of [top, bottom]) {
      if (slot > 0 && !cardGap && edge === shared) continue;
      page.drawLine({
        start: { x: 0, y: pt(edge) },
        end: { x: pt(paperWidth), y: pt(edge) },
        ...style,
      });
    }
  }

  for (let slot = 0; slot < Math.min(columns, count); slot++) {
    const left = cardPosition(slot, face, layout, mode).x;
    const right = left + cardSize;
    const shared = face === 'qr' && mode === 'long-edge' ? right : left;
    for (const edge of [left, right]) {
      if (slot > 0 && !cardGap && edge === shared) continue;
      page.drawLine({
        start: { x: pt(edge), y: 0 },
        end: { x: pt(edge), y: pt(paperHeight) },
        ...style,
      });
    }
  }
}

async function embedCardFace(
  document: PDFDocument,
  item: PrintableCard,
  position: number,
  face: keyof CardTemplates,
  templates: CardTemplates,
  cardSize: number,
  signal?: AbortSignal,
) {
  try {
    signal?.throwIfAborted();
    const faceData = await renderCardFaceForPdf(item, templates[face], cardSize, signal);
    signal?.throwIfAborted();

    if (faceData.kind === 'rgb') {
      const image = document.context.stream(faceData.data, {
        Type: 'XObject',
        Subtype: 'Image',
        Width: faceData.width,
        Height: faceData.height,
        ColorSpace: 'DeviceRGB',
        BitsPerComponent: 8,
        Filter: 'FlateDecode',
      });

      return { kind: 'rgb' as const, ref: document.context.register(image) };
    }

    const image = await document.embedPng(faceData.data);
    signal?.throwIfAborted();
    // Embed immediately so pdf-lib can release the uncompressed image data.
    await image.embed();
    signal?.throwIfAborted();

    return { kind: 'png' as const, image };
  } catch (error) {
    signal?.throwIfAborted();
    throw new CardExportError(item, position, face, error);
  }
}

function drawCardFace(
  page: PDFPage,
  face: { readonly kind: 'png'; readonly image: PDFImage } | { readonly kind: 'rgb'; readonly ref: PDFRef },
  x: number,
  y: number,
  size: number,
) {
  if (face.kind === 'png') {
    page.drawImage(face.image, { x, y, width: size, height: size });
    return;
  }

  const name = page.node.newXObject('Image', face.ref);
  page.pushOperators(pushGraphicsState(), translate(x, y), scale(size, size), drawObject(name), popGraphicsState());
}

export async function generateCardPdf(
  cards: readonly PrintableCard[],
  templates: CardTemplates = defaultTemplatePreset.templates,
  settings: PrintSettings = defaultPrintSettings,
  signal?: AbortSignal,
): Promise<Uint8Array<ArrayBuffer>> {
  signal?.throwIfAborted();
  if (cards.length === 0) throw new Error('No cards to print');

  const printLayout = createPrintLayout(settings.cardSize, settings.cardGap);
  if (!printLayout || !['long-edge', 'short-edge'].includes(settings.duplexMode))
    throw new Error('Invalid print settings');

  const { cardsPerSheet } = printLayout;

  const document = await PDFDocument.create();
  signal?.throwIfAborted();
  document.setTitle('HitsCraft cards');
  document.setCreator('HitsCraft');

  const preferences = document.catalog.getOrCreateViewerPreferences();
  preferences.setDuplex(settings.duplexMode === 'long-edge' ? Duplex.DuplexFlipLongEdge : Duplex.DuplexFlipShortEdge);
  preferences.setPrintScaling(PrintScaling.None);

  for (let start = 0; start < cards.length; start += cardsPerSheet) {
    signal?.throwIfAborted();
    const front = document.addPage([pt(printLayout.paperWidth), pt(printLayout.paperHeight)]);
    const back = document.addPage([pt(printLayout.paperWidth), pt(printLayout.paperHeight)]);

    for (const [slot, item] of cards.slice(start, start + cardsPerSheet).entries()) {
      signal?.throwIfAborted();
      const informationPosition = cardPosition(slot, 'information', printLayout, settings.duplexMode);
      const qrPosition = cardPosition(slot, 'qr', printLayout, settings.duplexMode);
      const informationY = pt(printLayout.paperHeight - informationPosition.y - printLayout.cardSize);
      const qrY = pt(printLayout.paperHeight - qrPosition.y - printLayout.cardSize);
      const size = pt(printLayout.cardSize);
      const image = await embedCardFace(
        document,
        item,
        start + slot + 1,
        'information',
        templates,
        printLayout.cardSize,
        signal,
      );
      drawCardFace(front, image, pt(informationPosition.x), informationY, size);

      const qrImage = await embedCardFace(
        document,
        item,
        start + slot + 1,
        'qr',
        templates,
        printLayout.cardSize,
        signal,
      );
      drawCardFace(back, qrImage, pt(qrPosition.x), qrY, size);

      // Process user input between cards so a changed configuration can cancel the export.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      signal?.throwIfAborted();
    }

    const count = Math.min(cardsPerSheet, cards.length - start);
    drawCutBorders(front, 'information', count, printLayout, settings.duplexMode);
    drawCutBorders(back, 'qr', count, printLayout, settings.duplexMode);
  }

  signal?.throwIfAborted();
  const bytes = await document.save();
  signal?.throwIfAborted();
  // pdf-lib returns an ordinary buffer. Keep the Blob-compatible view without
  // copying the full document, falling back only for shared storage.
  return bytes.buffer instanceof ArrayBuffer
    ? new Uint8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    : new Uint8Array(bytes);
}
