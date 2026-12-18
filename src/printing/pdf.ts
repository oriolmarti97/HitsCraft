import { Duplex, PDFDocument, PrintScaling, rgb, type PDFPage } from 'pdf-lib';
import QRCode from 'qrcode';
import {
  cardPosition,
  cardsPerSheet,
  hitsterCardUrl,
  millimetersToPoints as pt,
  printLayout,
  type PrintableCard,
} from './layout';
import { renderInformationFace } from './template';

function drawCutBorder(page: PDFPage, x: number, y: number) {
  page.drawRectangle({
    x: pt(x),
    y: pt(printLayout.paperHeight - y - printLayout.cardSize),
    width: pt(printLayout.cardSize),
    height: pt(printLayout.cardSize),
    borderWidth: 0.3,
    borderColor: rgb(0.65, 0.65, 0.65),
  });
}

function drawQrFace(page: PDFPage, item: PrintableCard, x: number, y: number) {
  const qr = QRCode.create(
    hitsterCardUrl(item.collection.sku, item.card.number),
    { errorCorrectionLevel: 'M' },
  );
  const quietZone = 4;
  const moduleSize = printLayout.qrSize / (qr.modules.size + quietZone * 2);
  const offset = (printLayout.cardSize - printLayout.qrSize) / 2;

  // Draw contiguous modules as vector rectangles to keep the printed QR sharp.
  for (let row = 0; row < qr.modules.size; row += 1) {
    let column = 0;
    while (column < qr.modules.size) {
      if (!qr.modules.get(row, column)) {
        column += 1;
        continue;
      }
      const start = column;
      while (column < qr.modules.size && qr.modules.get(row, column))
        column += 1;
      page.drawRectangle({
        x: pt(x + offset + (start + quietZone) * moduleSize),
        y: pt(
          printLayout.paperHeight -
            y -
            offset -
            (row + quietZone + 1) * moduleSize,
        ),
        width: pt((column - start) * moduleSize),
        height: pt(moduleSize),
        color: rgb(0, 0, 0),
      });
    }
  }
}

export async function generateCardPdf(
  cards: readonly PrintableCard[],
): Promise<Uint8Array<ArrayBuffer>> {
  if (cards.length === 0) throw new Error('No cards to print');
  const document = await PDFDocument.create();
  document.setTitle('HitsCraft cards');
  document.setCreator('HitsCraft');
  const preferences = document.catalog.getOrCreateViewerPreferences();
  preferences.setDuplex(Duplex.DuplexFlipLongEdge);
  preferences.setPrintScaling(PrintScaling.None);

  for (let start = 0; start < cards.length; start += cardsPerSheet) {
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
      const informationPosition = cardPosition(slot, 'information');
      const qrPosition = cardPosition(slot, 'qr');
      const image = await document.embedPng(renderInformationFace(item));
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
      drawCutBorder(front, informationPosition.x, informationPosition.y);
      drawQrFace(back, item, qrPosition.x, qrPosition.y);
      drawCutBorder(back, qrPosition.x, qrPosition.y);
    }
    // Let the browser paint the busy state between sheets in a large export.
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
  }

  return new Uint8Array(await document.save());
}
