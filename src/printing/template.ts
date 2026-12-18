import type { PrintableCard } from './layout';
import { printLayout } from './layout';

// Rendering at 300 dpi lets the browser's fonts cover imported Unicode text.
const pixelsPerMillimeter = 300 / 25.4;
const pixels = (millimeters: number) => millimeters * pixelsPerMillimeter;

function wrapText(
  context: CanvasRenderingContext2D,
  text: string,
  width: number,
): string[] {
  const lines: string[] = [];
  let line = '';

  for (const word of text.split(/\s+/u)) {
    const candidate = line ? `${line} ${word}` : word;
    if (context.measureText(candidate).width <= width) {
      line = candidate;
      continue;
    }

    if (line) lines.push(line);
    line = '';
    for (const character of word) {
      if (line && context.measureText(line + character).width > width) {
        lines.push(line);
        line = '';
      }
      line += character;
    }
  }

  if (line) lines.push(line);
  return lines;
}

function drawTextBlock(
  context: CanvasRenderingContext2D,
  text: string,
  top: number,
  height: number,
  maxSize: number,
  bold = false,
) {
  const width = pixels(printLayout.cardSize - 8);
  for (let fontSize = pixels(maxSize); fontSize >= 14; fontSize -= 1) {
    context.font = `${bold ? 700 : 400} ${fontSize}px system-ui, sans-serif`;
    const lines = wrapText(context, text, width);
    const lineHeight = fontSize * 1.25;
    if (lines.length * lineHeight > pixels(height)) continue;

    const firstLine =
      pixels(top) + (pixels(height) - lines.length * lineHeight) / 2;
    lines.forEach((line, index) => {
      context.fillText(
        line,
        pixels(printLayout.cardSize / 2),
        firstLine + index * lineHeight,
      );
    });
    return;
  }

  throw new Error('Card text exceeds the printable area');
}

export function renderInformationFace(item: PrintableCard): string {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.ceil(pixels(printLayout.cardSize));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas rendering is unavailable');

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#161321';
  context.textAlign = 'center';
  context.textBaseline = 'top';

  drawTextBlock(context, item.card.year, 3, 10, 8, true);
  drawTextBlock(context, item.card.song, 14, 14, 4, true);
  drawTextBlock(context, item.card.author, 29, 10, 3.2);
  drawTextBlock(context, item.collection.name, 41, 5, 2.2);
  drawTextBlock(
    context,
    `${item.collection.sku} / ${item.card.number}`,
    47,
    4,
    2.2,
  );
  drawTextBlock(context, item.card.spotifyId, 53, 4, 1.9);

  return canvas.toDataURL('image/png');
}
