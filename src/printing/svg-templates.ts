import QRCode from 'qrcode';
import { evaluateFormula } from './formula';
import {
  cardRasterSize,
  defaultPrintSettings,
  hitsterCardUrl,
  type PrintableCard,
} from './layout';

export interface CardTemplates {
  readonly information: string;
  readonly qr: string;
}

export const defaultTemplates: CardTemplates = {
  information: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
  <defs>
    <linearGradient id="information-background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl({{= (year * 17 + cardNumber % 31) % 360}}, 44%, 18%)" />
      <stop offset="1" stop-color="hsl({{= (year * 17 + cardNumber % 31 + 18) % 360}}, 44%, 20%)" />
    </linearGradient>
  </defs>
  <rect width="60" height="60" fill="url(#information-background)" />
  <circle cx="60" cy="0" r="26" fill="#ffb5ce" opacity="0.08" />
  <circle cx="0" cy="60" r="22" fill="#d5b6ff" opacity="0.08" />
  <line x1="5" y1="15" x2="55" y2="15" stroke="#f1c3e3" stroke-opacity="0.4" stroke-width="0.2" />
  <g font-family="system-ui, sans-serif" text-anchor="middle">
    <text x="30" y="10.5" font-size="3.1" font-weight="600" fill="#f7ddf0">{{author}}</text>
    <text x="30" y="33" font-size="14" font-weight="800" letter-spacing="-0.7" fill="#fff4df">{{year}}</text>
    <text x="30" y="43.5" font-size="3.3" font-weight="600" fill="#fff5fc">{{song}}</text>
    <text x="5" y="55" font-size="2" text-anchor="start" fill="#edcce4">{{gameName}}</text>
  </g>
</svg>`,
  qr: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
  <defs>
    <linearGradient id="qr-background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#102a38" />
      <stop offset="1" stop-color="#17635b" />
    </linearGradient>
  </defs>
  <rect width="60" height="60" fill="url(#qr-background)" />
  <circle cx="0" cy="0" r="25" fill="#75e4c4" opacity="0.08" />
  <circle cx="60" cy="60" r="25" fill="#75e4c4" opacity="0.08" />
  <rect x="11.5" y="11.5" width="37" height="37" rx="3" fill="white" />
  <svg x="14" y="14" width="32" height="32" viewBox="0 0 1 1">
    {{qr}}
  </svg>
</svg>`,
};

export type TemplateErrorCode =
  | 'invalidSvg'
  | 'unsupportedElement'
  | 'unsupportedAttribute'
  | 'externalResource'
  | 'invalidFormula'
  | 'unknownPlaceholder';

export class SvgTemplateError extends Error {
  constructor(
    readonly code: TemplateErrorCode,
    readonly detail = '',
  ) {
    super(`${code}: ${detail}`);
  }
}

const svgNamespace = 'http://www.w3.org/2000/svg';
const allowedElements = new Set([
  'svg',
  'g',
  'rect',
  'circle',
  'ellipse',
  'line',
  'path',
  'polygon',
  'polyline',
  'text',
  'tspan',
  'title',
  'desc',
  'defs',
  'linearGradient',
  'radialGradient',
  'stop',
  'clipPath',
  'use',
]);
const allowedAttributes = new Set([
  'xmlns',
  'xmlns:xlink',
  'id',
  'viewBox',
  'width',
  'height',
  'x',
  'y',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x1',
  'x2',
  'y1',
  'y2',
  'd',
  'points',
  'transform',
  'fill',
  'stroke',
  'stroke-width',
  'fill-opacity',
  'stroke-opacity',
  'opacity',
  'fill-rule',
  'clip-rule',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-dasharray',
  'stroke-dashoffset',
  'stroke-miterlimit',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'text-anchor',
  'dominant-baseline',
  'alignment-baseline',
  'letter-spacing',
  'word-spacing',
  'textLength',
  'lengthAdjust',
  'dx',
  'dy',
  'rotate',
  'color',
  'preserveAspectRatio',
  'clip-path',
  'clipPathUnits',
  'gradientUnits',
  'gradientTransform',
  'spreadMethod',
  'offset',
  'stop-color',
  'stop-opacity',
  'fx',
  'fy',
  'fr',
  'href',
  'xlink:href',
  'xml:space',
]);

function escapeXml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) => `&#${character.charCodeAt(0)};`,
  );
}

function qrMarkup(item: PrintableCard): string {
  const { modules } = QRCode.create(
    hitsterCardUrl(item.collection.sku, item.card.number),
    { errorCorrectionLevel: 'M' },
  );
  const size = modules.size + 8;
  const rectangles: string[] = [];
  for (let row = 0; row < modules.size; row += 1) {
    for (let column = 0; column < modules.size; column += 1) {
      if (modules.get(row, column))
        rectangles.push(
          `<rect x="${column + 4}" y="${row + 4}" width="1" height="1" />`,
        );
    }
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="1" height="1"><rect width="${size}" height="${size}" fill="white" /><g fill="black">${rectangles.join('')}</g></svg>`;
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
  if (
    document
      .createTreeWalker(root, NodeFilter.SHOW_PROCESSING_INSTRUCTION)
      .nextNode()
  ) {
    throw new SvgTemplateError('externalResource');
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
  for (const element of [root, ...root.querySelectorAll('*')]) {
    if (
      element.namespaceURI !== svgNamespace ||
      !allowedElements.has(element.localName)
    ) {
      throw new SvgTemplateError('unsupportedElement', element.localName);
    }
    for (const attribute of element.attributes) {
      if (!allowedAttributes.has(attribute.name))
        throw new SvgTemplateError('unsupportedAttribute', attribute.name);
      const value = attribute.value.trim();
      if (attribute.localName === 'href' && !/^#[\w:.-]+$/.test(value))
        throw new SvgTemplateError('externalResource');
      if (
        ['fill', 'stroke', 'color', 'stop-color', 'clip-path'].includes(
          attribute.name,
        ) &&
        !/^(?:[a-z]+|#[a-f\d]{3,8}|(?:rgb|rgba|hsl|hsla)\([\d.,%\s/+-]+\)|url\(\s*#[\w:.-]+\s*\))$/i.test(
          value,
        )
      ) {
        throw new SvgTemplateError('externalResource');
      }
    }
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
