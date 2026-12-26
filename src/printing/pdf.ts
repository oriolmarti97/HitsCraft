import { Duplex, PDFDocument, PrintScaling, rgb, type PDFPage } from 'pdf-lib';
import {
  cardPosition,
  createPrintLayout,
  defaultPrintSettings,
  millimetersToPoints as pt,
  type PrintLayout,
  type PrintSettings,
  type PrintableCard,
} from './layout';
import { renderCardFace } from './template';
import type { CardTemplates } from './svg-templates';
import { defaultTemplatePreset } from './template-presets';
import { CardExportError } from './card-export-error';

function drawCutBorder(page: PDFPage, { x, y }: { x: number; y: number }, printLayout: PrintLayout) {
  const left = x;
  const right = x + printLayout.cardSize;
  const top = printLayout.paperHeight - y;
  const bottom = top - printLayout.cardSize;
  const style = { thickness: 0.3, color: rgb(0.8, 0.8, 0.8) };

  for (const edge of [top, bottom]) {
    page.drawLine({
      start: { x: 0, y: pt(edge) },
      end: { x: pt(printLayout.paperWidth), y: pt(edge) },
      ...style,
    });
  }

  for (const edge of [left, right]) {
    page.drawLine({
      start: { x: pt(edge), y: 0 },
      end: { x: pt(edge), y: pt(printLayout.paperHeight) },
      ...style,
    });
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
    const png = await renderCardFace(item, templates[face], cardSize);
    signal?.throwIfAborted();
    const image = await document.embedPng(png);
    signal?.throwIfAborted();
    return image;
  } catch (error) {
    signal?.throwIfAborted();
    throw new CardExportError(item, position, face, error);
  }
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
      const image = await embedCardFace(
        document,
        item,
        start + slot + 1,
        'information',
        templates,
        printLayout.cardSize,
        signal,
      );
      front.drawImage(image, {
        x: pt(informationPosition.x),
        y: pt(printLayout.paperHeight - informationPosition.y - printLayout.cardSize),
        width: pt(printLayout.cardSize),
        height: pt(printLayout.cardSize),
      });
      const qrImage = await embedCardFace(
        document,
        item,
        start + slot + 1,
        'qr',
        templates,
        printLayout.cardSize,
        signal,
      );
      back.drawImage(qrImage, {
        x: pt(qrPosition.x),
        y: pt(printLayout.paperHeight - qrPosition.y - printLayout.cardSize),
        width: pt(printLayout.cardSize),
        height: pt(printLayout.cardSize),
      });
      // Process user input between cards so a changed configuration can cancel the export.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      signal?.throwIfAborted();
    }

    for (let slot = 0; slot < Math.min(cardsPerSheet, cards.length - start); slot++) {
      const mode = settings.duplexMode;
      const info = cardPosition(slot, 'information', printLayout, mode);
      const qr = cardPosition(slot, 'qr', printLayout, mode);
      drawCutBorder(front, info, printLayout);
      drawCutBorder(back, qr, printLayout);
    }
  }

  signal?.throwIfAborted();
  const bytes = await document.save();
  signal?.throwIfAborted();
  return new Uint8Array(bytes);
}
