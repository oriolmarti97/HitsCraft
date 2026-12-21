import QRCode from 'qrcode';
import { evaluateFormula } from './formula';
import {
  cardRasterSize,
  defaultQrColor,
  defaultPrintSettings,
  hitsterCardUrl,
  type PrintableCard,
} from './layout';

export interface CardTemplates {
  readonly information: string;
  readonly qr: string;
}

export type TemplateErrorCode =
  'invalidSvg' | 'invalidFormula' | 'unknownPlaceholder';

export class SvgTemplateError extends Error {
  constructor(
    readonly code: TemplateErrorCode,
    readonly detail = '',
  ) {
    super(`${code}: ${detail}`);
  }
}

const svgNamespace = 'http://www.w3.org/2000/svg';
function escapeXml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

function qrMarkup(item: PrintableCard): string {
  const color = item.qrColor ?? defaultQrColor;
  if (!/^#[\da-f]{6}$/i.test(color)) throw new Error('Invalid QR color');
  const background = `#${(0xffffff ^ parseInt(color.slice(1), 16)).toString(16).padStart(6, '0')}`;
  const { modules } = QRCode.create(
    hitsterCardUrl(item.collection.sku, item.card.number, item.qrLocale),
    { errorCorrectionLevel: 'M' },
  );
  const size = modules.size;
  const segments: string[] = [];
  for (let row = 0; row < modules.size; row += 1) {
    let column = 0;
    while (column < size) {
      if (!modules.get(row, column)) {
        column += 1;
        continue;
      }
      const start = column;
      while (column < size && modules.get(row, column)) column += 1;
      segments.push(`M${start} ${row}h${column - start}v1H${start}z`);
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="1" height="1"><rect width="${size}" height="${size}" fill="${background}" /><path fill="${color}" d="${segments.join('')}" /></svg>`;
}

function validateSvg(source: string): SVGSVGElement {
  if (/<!DOCTYPE|<!ENTITY/i.test(source))
    throw new SvgTemplateError('invalidSvg');
  const document = new DOMParser().parseFromString(source, 'image/svg+xml');
  const root = document.documentElement;
  if (
    document.querySelector('parsererror') ||
    root.localName !== 'svg' ||
    root.namespaceURI !== svgNamespace
  ) {
    throw new SvgTemplateError('invalidSvg');
  }
  const viewBox = root
    .getAttribute('viewBox')
    ?.trim()
    .split(/[\s,]+/)
    .map(Number);
  if (
    !viewBox ||
    viewBox.length !== 4 ||
    !viewBox.every(Number.isFinite) ||
    (viewBox[2] ?? 0) <= 0 ||
    (viewBox[3] ?? 0) <= 0
  ) {
    throw new SvgTemplateError('invalidSvg');
  }
  if (!(root instanceof SVGSVGElement))
    throw new SvgTemplateError('invalidSvg');
  return root;
}

export function buildCardSvg(
  template: string,
  item: PrintableCard,
  cardSize = defaultPrintSettings.cardSize,
): string {
  const values: Readonly<Record<string, string>> = {
    song: item.card.song,
    author: item.card.author,
    year: item.card.year,
    gameName: item.gameName ?? '',
    collectionName: item.collection.name,
    collectionSku: item.collection.sku,
    cardNumber: item.card.number,
    spotifyId: item.card.spotifyId,
  };
  const source = template.replace(
    /{{\s*([^{}]+?)\s*}}/g,
    (_, content: string) => {
      const field = content.trim();
      if (field.startsWith('=')) {
        try {
          const numeric = (value: string) => {
            const number = Number(value.trim());
            return Number.isFinite(number) ? number : 0;
          };
          return String(
            evaluateFormula(field.slice(1), {
              year: numeric(item.card.year),
              cardNumber: numeric(item.card.number),
            }),
          );
        } catch {
          throw new SvgTemplateError('invalidFormula');
        }
      }
      if (field === 'qr') return qrMarkup(item);
      const value = values[field];
      if (value === undefined || !Object.hasOwn(values, field))
        throw new SvgTemplateError('unknownPlaceholder', field);
      return escapeXml(value);
    },
  );
  const root = validateSvg(source);
  root.setAttribute('width', String(cardRasterSize(cardSize)));
  root.setAttribute('height', String(cardRasterSize(cardSize)));
  return new XMLSerializer().serializeToString(root);
}
