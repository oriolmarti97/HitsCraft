import type { PrintableCard } from './layout';
import { cardRasterSize, defaultPrintSettings } from './layout';
import { buildCardSvg } from './svg-templates';

export async function renderCardFace(
  item: PrintableCard,
  template: string,
  cardSize = defaultPrintSettings.cardSize,
): Promise<string> {
  const svg = buildCardSvg(template, item, cardSize);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();

  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = cardRasterSize(cardSize);

  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/png');
}
