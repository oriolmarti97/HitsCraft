import {
  defaultPrintSettings,
  hitsterCardUrl,
  QrUrlError,
  type PrintableCard,
} from './printing/layout';
import {
  buildCardSvg,
  SvgTemplateError,
  type CardTemplates,
} from './printing/svg-templates';
import { CardExportError } from './printing/card-export-error';
import { messages } from './locales/en';

export type TemplatePreview =
  | { readonly ok: true; readonly svg: string }
  | { readonly ok: false; readonly error: string };

export function templateErrorMessage(error: unknown): string {
  if (error instanceof CardExportError) {
    return cardErrorMessage(
      error.item,
      error.position,
      error.face,
      error.cause instanceof SvgTemplateError ||
        error.cause instanceof QrUrlError
        ? templateErrorMessage(error.cause)
        : messages.pdf.renderError,
    );
  }
  if (error instanceof QrUrlError) return messages.pdf[error.code];
  return error instanceof SvgTemplateError
    ? messages.templates.errors[error.code](error.detail)
    : messages.pdf.error;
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

interface CardPreview {
  readonly item: PrintableCard;
  readonly faces: Readonly<Record<keyof CardTemplates, TemplatePreview>>;
}

interface PreviewIssue {
  readonly item: PrintableCard;
  readonly position: number;
  readonly face: keyof CardTemplates;
  readonly error: string;
}

export interface ExportPreview {
  readonly cards: readonly CardPreview[];
  readonly issues: readonly PreviewIssue[];
}

export function previewCards(
  templates: CardTemplates,
  cards: readonly PrintableCard[],
  cardSize = defaultPrintSettings.cardSize,
): ExportPreview {
  const previews = cards.map((item) => {
    let qr: TemplatePreview;
    try {
      hitsterCardUrl(item.collection.sku, item.card.number, item.qrLocale);
      qr = previewTemplate(templates.qr, item, cardSize);
    } catch (error) {
      qr = { ok: false, error: templateErrorMessage(error) };
    }
    return {
      item,
      faces: {
        information: previewTemplate(templates.information, item, cardSize),
        qr,
      },
    };
  });
  const faces = ['information', 'qr'] as const;
  return {
    cards: previews,
    issues: previews.flatMap((preview, index) =>
      faces.flatMap((face) => {
        const result = preview.faces[face];
        return result.ok
          ? []
          : [
              {
                item: preview.item,
                position: index + 1,
                face,
                error: result.error,
              },
            ];
      }),
    ),
  };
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
