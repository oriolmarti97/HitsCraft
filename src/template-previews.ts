import { defaultPrintSettings, type PrintableCard } from './printing/layout';
import { buildCardSvg, SvgTemplateError } from './printing/svg-templates';
import { messages } from './locales/en';

export type TemplatePreview =
  | { readonly ok: true; readonly svg: string }
  | { readonly ok: false; readonly error: string };

export function templateErrorMessage(error: unknown): string {
  return error instanceof SvgTemplateError
    ? messages.templates.errors[error.code](error.detail)
    : messages.pdf.error;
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
