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

function drawCutBorder(
  page: PDFPage,
  x: number,
  y: number,
  printLayout: PrintLayout,
) {
  page.drawRectangle({
    x: pt(x),
    y: pt(printLayout.paperHeight - y - printLayout.cardSize),
    width: pt(printLayout.cardSize),
    height: pt(printLayout.cardSize),
    borderWidth: 0.3,
    borderColor: rgb(0.65, 0.65, 0.65),
  });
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
  if (
    !printLayout ||
    !['long-edge', 'short-edge'].includes(settings.duplexMode)
  )
    throw new Error('Invalid print settings');
  const { cardsPerSheet } = printLayout;
  const document = await PDFDocument.create();
  signal?.throwIfAborted();
  document.setTitle('HitsCraft cards');
  document.setCreator('HitsCraft');
  const preferences = document.catalog.getOrCreateViewerPreferences();
  preferences.setDuplex(
    settings.duplexMode === 'long-edge'
      ? Duplex.DuplexFlipLongEdge
      : Duplex.DuplexFlipShortEdge,
  );
  preferences.setPrintScaling(PrintScaling.None);

  for (let start = 0; start < cards.length; start += cardsPerSheet) {
    signal?.throwIfAborted();
    const front = document.addPage([
      pt(printLayout.paperWidth),
      pt(printLayout.paperHeight),
    ]);
    const back = document.addPage([
      pt(printLayout.paperWidth),
      pt(printLayout.paperHeight),
    ]);

    for (const [slot, item] of cards
      .slice(start, start + cardsPerSheet)
      .entries()) {
      signal?.throwIfAborted();
      const informationPosition = cardPosition(
        slot,
        'information',
        printLayout,
        settings.duplexMode,
      );
      const qrPosition = cardPosition(
        slot,
        'qr',
        printLayout,
        settings.duplexMode,
      );
      const informationPng = await renderCardFace(
        item,
        templates.information,
        printLayout.cardSize,
      );
      signal?.throwIfAborted();
      const image = await document.embedPng(informationPng);
      signal?.throwIfAborted();
      front.drawImage(image, {
        x: pt(informationPosition.x),
        y: pt(
          printLayout.paperHeight -
            informationPosition.y -
            printLayout.cardSize,
        ),
        width: pt(printLayout.cardSize),
        height: pt(printLayout.cardSize),
      });
      drawCutBorder(
        front,
        informationPosition.x,
        informationPosition.y,
        printLayout,
      );
      const qrPng = await renderCardFace(
        item,
        templates.qr,
        printLayout.cardSize,
      );
      signal?.throwIfAborted();
      const qrImage = await document.embedPng(qrPng);
      signal?.throwIfAborted();
      back.drawImage(qrImage, {
        x: pt(qrPosition.x),
        y: pt(printLayout.paperHeight - qrPosition.y - printLayout.cardSize),
        width: pt(printLayout.cardSize),
        height: pt(printLayout.cardSize),
      });
      drawCutBorder(back, qrPosition.x, qrPosition.y, printLayout);
      // Process user input between cards so a changed configuration can cancel the export.
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      signal?.throwIfAborted();
    }
  }

  signal?.throwIfAborted();
  const bytes = await document.save();
  signal?.throwIfAborted();
  return new Uint8Array(bytes);
}
