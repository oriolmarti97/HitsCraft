import { defaultPrintSettings, hitsterCardUrl, QrUrlError, type PrintableCard } from './printing/layout';
import {
  buildCardSvg,
  createCardQr,
  hasOnlyDataPlaceholders,
  hasSafeGameNamePositions,
  qrByteCapacity,
  usesTemplatePlaceholder,
  validateDataSubstitutions,
  validateGameNameXml,
  validateTemplate,
  SvgTemplateError,
  type CardTemplates,
} from './printing/svg-templates';
import { CardExportError } from './printing/card-export-error';
import { messages } from './locales/en';

export type TemplatePreview =
  { readonly ok: true; readonly svg: string } | { readonly ok: false; readonly error: string };

export function templateErrorMessage(error: unknown): string {
  if (error instanceof CardExportError) {
    return cardErrorMessage(
      error.item,
      error.position,
      error.face,
      error.cause instanceof SvgTemplateError || error.cause instanceof QrUrlError
        ? templateErrorMessage(error.cause)
        : messages.pdf.renderError,
    );
  }
  if (error instanceof QrUrlError) return messages.pdf[error.code];
  return error instanceof SvgTemplateError ? messages.templates.errors[error.code](error.detail) : messages.pdf.error;
}

export function cardErrorMessage(
  item: PrintableCard,
  position: number,
  face: keyof CardTemplates,
  error: string,
): string {
  return messages.pdf.cardError(
    position,
    item.collection.name,
    item.collection.sku,
    item.card.number,
    messages.pdf.previewFaces[face],
    error,
  );
}

export interface PreviewIssue {
  readonly item: PrintableCard;
  readonly position: number;
  readonly face: keyof CardTemplates;
  readonly error: string;
}

export function validateCardIdentifiers(
  cards: readonly PrintableCard[],
  templates?: CardTemplates,
): readonly PreviewIssue[] {
  return cards.flatMap((item, index) => {
    try {
      hitsterCardUrl(item.collection.sku, item.card.number);
      return [];
    } catch (error) {
      const faces: (keyof CardTemplates)[] =
        templates && /{{\s*qr\s*}}/.test(templates.information) ? ['information', 'qr'] : ['qr'];
      return faces.map((face) => ({
        item,
        position: index + 1,
        face,
        error: templateErrorMessage(error),
      }));
    }
  });
}

export function validateQrCapacity(
  templates: CardTemplates,
  cards: readonly PrintableCard[],
  locale: string,
): readonly PreviewIssue[] {
  const faces = (['information', 'qr'] as const).filter((face) => /{{\s*qr\s*}}/.test(templates[face]));
  if (!faces.length) return [];

  return cards.flatMap((item, index) => {
    let url: string;

    try {
      url = hitsterCardUrl(item.collection.sku, item.card.number, locale);
    } catch {
      // Identifier and locale errors are reported separately.
      return [];
    }

    // Every URL is ASCII after encoding. A version 40 QR at level M can
    // always hold 2331 bytes in byte mode; longer URLs may fit using mixed
    // modes, so let the same encoder used for rendering decide those cases.
    if (url.length <= qrByteCapacity) return [];

    try {
      createCardQr(url);
      return [];
    } catch {
      return faces.map((face) => ({
        item,
        position: index + 1,
        face,
        error: messages.pdf.qrCapacityExceeded,
      }));
    }
  });
}

type PreparedCardValidation =
  | { readonly kind: 'safe' }
  | { readonly kind: 'fixed'; readonly error: string | null }
  | { readonly kind: 'dependent' };

export interface PreparedTemplateValidation {
  readonly dependentCount: number;
  immediate(gameName: string): readonly PreviewIssue[];
  dependentChunk(gameName: string, start: number, size: number): readonly PreviewIssue[];
}

export interface TemplateValidationPreparation {
  prepareNext(size: number): boolean;
  finish(): PreparedTemplateValidation;
}

// Prepare once per face and selection; editing the shared game name then only
// revalidates XML where that value can affect its structure or the viewBox.
export function createCardTemplateValidation(
  template: string,
  cards: readonly PrintableCard[],
  face: keyof CardTemplates,
): TemplateValidationPreparation {
  const usesGameName = usesTemplatePlaceholder(template, 'gameName');
  const dataOnly = hasOnlyDataPlaceholders(template);
  const prepared: PreparedCardValidation[] = [];

  const prepareCard = (item: PrintableCard): PreparedCardValidation => {
    if (dataOnly || !usesGameName) {
      try {
        if (dataOnly) validateDataSubstitutions(template, item);
        else validateTemplate(template, item);
        return usesGameName ? { kind: 'safe' } : { kind: 'fixed', error: null };
      } catch (error) {
        return { kind: 'fixed', error: templateErrorMessage(error) };
      }
    }

    try {
      return hasSafeGameNamePositions(template, item) ? { kind: 'safe' } : { kind: 'dependent' };
    } catch (error) {
      // XML errors can depend on the marker; formula and placeholder errors cannot.
      if (error instanceof SvgTemplateError && error.code !== 'invalidSvg')
        return { kind: 'fixed', error: templateErrorMessage(error) };
      return { kind: 'dependent' };
    }
  };

  const prepareNext = (size: number): boolean => {
    const end = Math.min(cards.length, prepared.length + size);
    while (prepared.length < end) {
      const item = cards[prepared.length];
      if (!item) throw new Error('Missing card during template validation');
      prepared.push(prepareCard(item));
    }
    return prepared.length === cards.length;
  };

  const finish = (): PreparedTemplateValidation => {
    if (prepared.length !== cards.length) throw new Error('Template validation preparation is incomplete');
    const dependent = cards.flatMap((item, index) => (prepared[index]?.kind === 'dependent' ? [{ item, index }] : []));
    const usesSafeName = prepared.some((entry) => entry.kind === 'safe');
    const hasErrors = prepared.some((entry) => entry.kind === 'fixed' && entry.error !== null);

    const immediate = (gameName: string): readonly PreviewIssue[] => {
      let nameError: string | null = null;
      if (usesSafeName) {
        try {
          validateGameNameXml(gameName);
        } catch (error) {
          nameError = templateErrorMessage(error);
        }
      }
      if (!hasErrors && nameError === null) return [];
      return cards.flatMap((item, index) => {
        const entry = prepared[index];
        if (!entry) return [];
        let error: string | null = null;
        if (entry.kind === 'fixed') error = entry.error;
        if (entry.kind === 'safe') error = nameError;
        return error === null ? [] : [{ item, position: index + 1, face, error }];
      });
    };

    const dependentChunk = (gameName: string, start: number, size: number): readonly PreviewIssue[] =>
      dependent.slice(start, start + size).flatMap(({ item, index }) => {
        try {
          validateTemplate(template, { ...item, gameName });
          return [];
        } catch (error) {
          return [
            {
              item,
              position: index + 1,
              face,
              error: templateErrorMessage(error),
            },
          ];
        }
      });

    return { dependentCount: dependent.length, immediate, dependentChunk };
  };

  return { prepareNext, finish };
}

export function previewTemplate(
  source: string,
  card: PrintableCard,
  cardSize = defaultPrintSettings.cardSize,
): TemplatePreview {
  try {
    return { ok: true, svg: buildCardSvg(source, card, cardSize) };
  } catch (error) {
    return { ok: false, error: templateErrorMessage(error) };
  }
}
