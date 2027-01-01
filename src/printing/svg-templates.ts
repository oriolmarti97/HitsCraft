import QRCode from 'qrcode';
import { evaluateFormula } from './formula';
import {
  cardRasterSize,
  defaultQrColor,
  defaultPrintSettings,
  hitsterCardUrl,
  QrUrlError,
  type PrintableCard,
} from './layout';

export interface CardTemplates {
  readonly information: string;
  readonly qr: string;
}

export type TemplateErrorCode = 'invalidSvg' | 'invalidFormula' | 'unknownPlaceholder';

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
  return value.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);
}

// Version 40 at level M can hold 2331 bytes, or at most 5596 digits.
// Bound the encoder's segment graph even for extremely long mixed-mode URLs.
export const qrByteCapacity = 2331;

export function createCardQr(url: string): QRCode.QRCode {
  if (url.length > 5596) throw new QrUrlError('qrCapacityExceeded');
  try {
    return QRCode.create(url, { errorCorrectionLevel: 'M' });
  } catch (error) {
    if (url.length > qrByteCapacity) throw new QrUrlError('qrCapacityExceeded');
    throw error;
  }
}

function qrMarkup(item: PrintableCard): string {
  const color = item.qrColor ?? defaultQrColor;
  if (!/^#[\da-f]{6}$/i.test(color)) throw new Error('Invalid QR color');

  const background = `#${(0xffffff ^ parseInt(color.slice(1), 16)).toString(16).padStart(6, '0')}`;

  const { modules } = createCardQr(hitsterCardUrl(item.collection.sku, item.card.number, item.qrLocale));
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

  return `<svg xmlns="${svgNamespace}" viewBox="0 0 ${size} ${size}" width="1" height="1"><rect width="${size}" height="${size}" fill="${background}" /><path fill="${color}" d="${segments.join('')}" /></svg>`;
}

function validateSvg(source: string): SVGSVGElement {
  if (/<!DOCTYPE|<!ENTITY/i.test(source)) throw new SvgTemplateError('invalidSvg');

  const document = new DOMParser().parseFromString(source, 'image/svg+xml');
  const root = document.documentElement;
  if (document.querySelector('parsererror') || root.localName !== 'svg' || root.namespaceURI !== svgNamespace) {
    throw new SvgTemplateError('invalidSvg');
  }

  if (!(root instanceof SVGSVGElement)) throw new SvgTemplateError('invalidSvg');
  // Use the renderer's number grammar and precision, including underflow.
  const { x, y, width, height } = root.viewBox.baseVal;
  if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
    throw new SvgTemplateError('invalidSvg');
  }
  return root;
}

function cardValues(item: PrintableCard): Readonly<Record<string, string>> {
  return {
    song: item.card.song,
    author: item.card.author,
    year: item.card.year,
    gameName: item.gameName ?? '',
    collectionName: item.collection.name,
    collectionSku: item.collection.sku,
    cardNumber: item.card.number,
    spotifyId: item.card.spotifyId,
  };
}

export function validateTemplate(template: string, item: PrintableCard): void {
  validateSvg(substituteTemplate(template, item, () => '<svg />'));
}

export function usesTemplatePlaceholder(template: string, name: string): boolean {
  return [...template.matchAll(/{{\s*([^{}]+?)\s*}}/g)].some((match) => match[1]?.trim() === name);
}

// Reusing validation is safe only when every occurrence is ordinary XML data.
// Names, namespaces, comments, CDATA and the root viewBox require validation
// with the actual value because it can change the document's validity.
export function hasSafeGameNamePositions(template: string, item: PrintableCard): boolean {
  const expected = [...template.matchAll(/{{\s*([^{}]+?)\s*}}/g)].filter(
    (match) => match[1]?.trim() === 'gameName',
  ).length;
  if (!expected) return true;
  // Inspect decoded XML as well as the source: character references can
  // otherwise create the marker in a different node and hide an unsafe use.
  const emptyRoot = validateSvg(substituteTemplate(template, { ...item, gameName: '' }, () => '<svg />'));
  const decodedValues: string[] = [];

  const collect = (node: Node) => {
    decodedValues.push(node.nodeName, node.nodeValue ?? '');
    if (node instanceof Element) {
      for (const attr of node.attributes) decodedValues.push(attr.name, attr.value);
    }
    for (const child of node.childNodes) collect(child);
  };

  collect(emptyRoot);

  let marker = 'HitsCraftGameNameMarker';
  const inputs = [template, ...Object.values(cardValues(item)), ...decodedValues];
  while (inputs.some((value) => value.includes(marker))) marker += 'x';

  const root = validateSvg(substituteTemplate(template, { ...item, gameName: marker }, () => '<svg />'));
  let found = 0;

  const inspect = (node: Node) => {
    // Isolated values cannot form forbidden XML sequences with adjacent data.
    if (node.nodeType === Node.TEXT_NODE && node.nodeValue === marker) found++;
    if (node instanceof Element) {
      for (const attr of node.attributes) {
        if (attr.namespaceURI || (node === root && attr.name === 'viewBox')) continue;
        if (attr.value === marker) found++;
      }
    }
    for (const child of node.childNodes) inspect(child);
  };

  inspect(root);
  return found === expected;
}

export function validateGameNameXml(value: string): void {
  validateSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><text>${escapeXml(value)}</text></svg>`);
}

function evaluateCardFormula(formula: string, item: PrintableCard): number {
  const numeric = (value: string) => {
    const number = Number(value.trim());
    return Number.isFinite(number) ? number : 0;
  };

  try {
    return evaluateFormula(formula, {
      year: numeric(item.card.year),
      cardNumber: numeric(item.card.number),
    });
  } catch {
    throw new SvgTemplateError('invalidFormula');
  }
}

export function buildCardSvg(template: string, item: PrintableCard, cardSize = defaultPrintSettings.cardSize): string {
  let qr: string | undefined;
  const source = substituteTemplate(template, item, () => (qr ??= qrMarkup(item)));

  const root = validateSvg(source);
  root.setAttribute('width', String(cardRasterSize(cardSize)));
  root.setAttribute('height', String(cardRasterSize(cardSize)));
  return new XMLSerializer().serializeToString(root);
}

function substituteTemplate(template: string, item: PrintableCard, qr: () => string): string {
  const values = cardValues(item);
  return template.replace(/{{\s*([^{}]+?)\s*}}/g, (_, content: string) => {
    const field = content.trim();
    if (field.startsWith('=')) {
      return String(evaluateCardFormula(field.slice(1), item));
    }
    if (field === 'qr') return qr();
    const value = values[field];
    if (value === undefined || !Object.hasOwn(values, field)) throw new SvgTemplateError('unknownPlaceholder', field);
    return escapeXml(value);
  });
}
