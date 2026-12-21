import type { PrintableCard } from './layout';
import type { CardTemplates } from './svg-templates';

export class CardExportError extends Error {
  constructor(
    readonly item: PrintableCard,
    readonly position: number,
    readonly face: keyof CardTemplates,
    cause: unknown,
  ) {
    super(`Could not export card ${position}, ${face} face`, { cause });
    this.name = 'CardExportError';
  }
}
