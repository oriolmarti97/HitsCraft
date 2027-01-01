import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { tick, type ComponentProps } from 'svelte';
import PdfExport from './PdfExport.svelte';
import { generateCardPdf } from './printing/pdf';
import { defaultPrintSettings, type PrintableCard } from './printing/layout';
import { defaultTemplatePreset } from './printing/template-presets';

vi.mock('./printing/pdf', () => ({ generateCardPdf: vi.fn() }));

const cards: readonly PrintableCard[] = [1, 2].map((number) => ({
  card: {
    number: String(number).padStart(5, '0'),
    spotifyId: `track-${number}`,
    song: `Song ${number}`,
    author: 'Artist',
    year: '2000',
  },
  collection: { name: 'Collection', sku: 'set' },
}));

const initialProps = {
  cards,
  gameName: 'My game',
  qrLocale: 'es',
  qrColor: '#000000',
  templates: defaultTemplatePreset.templates,
  templatesValid: true,
  settings: defaultPrintSettings,
} satisfies ComponentProps<typeof PdfExport>;

const changes = [
  { name: 'game name', props: { gameName: 'Another game' } },
  { name: 'QR locale', props: { qrLocale: 'fr' } },
  { name: 'QR color', props: { qrColor: '#123456' } },
  {
    name: 'card size',
    props: { settings: { ...defaultPrintSettings, cardSize: 70 } },
  },
  {
    name: 'card gap',
    props: { settings: { ...defaultPrintSettings, cardGap: 5 } },
  },
  {
    name: 'duplex mode',
    props: { settings: { ...defaultPrintSettings, duplexMode: 'short-edge' } },
  },
  {
    name: 'information template',
    props: {
      templates: { ...defaultTemplatePreset.templates, information: '<svg />' },
    },
  },
  {
    name: 'QR template',
    props: { templates: { ...defaultTemplatePreset.templates, qr: '<svg />' } },
  },
  {
    name: 'card metadata',
    props: {
      cards: cards.map((item) => ({
        ...item,
        card: { ...item.card, song: 'Edited song' },
      })),
    },
  },
  { name: 'included cards', props: { cards: cards.slice(0, 1) } },
  { name: 'card order', props: { cards: [...cards].reverse() } },
] satisfies readonly {
  readonly name: string;
  readonly props: Partial<ComponentProps<typeof PdfExport>>;
}[];

function pendingPdf() {
  let cancel: (reason: unknown) => void = () => {
    throw new Error('PDF generation has not started');
  };
  const promise = new Promise<Uint8Array<ArrayBuffer>>((_resolve, reject) => {
    cancel = reject;
  });
  const generate: typeof generateCardPdf = (...args) => {
    const signal = args[3];
    signal?.addEventListener('abort', () => cancel(signal.reason), {
      once: true,
    });
    return promise;
  };
  return { promise, generate };
}

beforeEach(() => {
  vi.mocked(generateCardPdf)
    .mockReset()
    .mockResolvedValue(new Uint8Array([1]));
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

test.each(changes)('invalidates the previous PDF when $name changes and allows regeneration', async ({ props }) => {
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  const screen = await render(PdfExport, initialProps);
  const button = screen.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  const again = screen.getByRole('link', {
    name: 'Download PDF again',
    exact: true,
  });
  await button.click();
  await expect.element(again).toBeVisible();
  await expect.element(screen.getByRole('status')).toHaveTextContent('PDF ready.');
  const previousUrl = again.element().getAttribute('href') ?? '';
  expect(previousUrl).toMatch(/^blob:/);

  await screen.rerender(props);
  await expect.element(again).not.toBeInTheDocument();
  await expect.element(screen.getByRole('status')).toHaveTextContent(/^$/);
  await expect.poll(() => revoke.mock.calls.map(([url]) => url)).toContain(previousUrl);

  await button.click();
  await expect.element(again).toBeVisible();
  await expect.element(again).not.toHaveAttribute('href', previousUrl);
  await expect.element(screen.getByRole('status')).toHaveTextContent('PDF ready.');
});

test('cancels a pending PDF when inputs change and permits a fresh export', async () => {
  const pending = pendingPdf();
  vi.mocked(generateCardPdf).mockImplementationOnce(pending.generate);
  const click = vi.mocked(HTMLAnchorElement.prototype.click);
  const createUrl = vi.spyOn(URL, 'createObjectURL');
  const screen = await render(PdfExport, initialProps);
  await screen.getByRole('button', { name: 'Download card PDF', exact: true }).click();
  await expect.element(screen.getByRole('button', { name: 'Generating PDF…', exact: true })).toBeDisabled();
  await screen.rerender({ gameName: 'Changed during generation' });

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('PDF generation cancelled because cards or export settings changed. Generate a new PDF.');
  expect(click).not.toHaveBeenCalled();
  expect(createUrl).not.toHaveBeenCalled();
  await expect.element(screen.getByRole('link', { name: 'Download PDF again' })).not.toBeInTheDocument();
  await expect.element(screen.getByRole('status')).toHaveTextContent(/^$/);

  await screen.getByRole('button', { name: 'Download card PDF', exact: true }).click();
  await expect.element(screen.getByRole('link', { name: 'Download PDF again' })).toBeVisible();
  expect(click).toHaveBeenCalledOnce();
  expect(generateCardPdf).toHaveBeenLastCalledWith(
    cards.map((item) => ({
      ...item,
      gameName: 'Changed during generation',
      qrLocale: 'es',
      qrColor: '#000000',
    })),
    defaultTemplatePreset.templates,
    defaultPrintSettings,
    expect.any(AbortSignal),
  );
});

test('does not publish a PDF after leaving the export screen during generation', async () => {
  const pending = pendingPdf();
  vi.mocked(generateCardPdf).mockImplementationOnce(pending.generate);
  const click = vi.mocked(HTMLAnchorElement.prototype.click);
  const createUrl = vi.spyOn(URL, 'createObjectURL');
  const screen = await render(PdfExport, initialProps);
  await screen.getByRole('button', { name: 'Download card PDF', exact: true }).click();
  await screen.unmount();
  await expect(pending.promise).rejects.toMatchObject({ name: 'AbortError' });
  await tick();
  expect(click).not.toHaveBeenCalled();
  expect(createUrl).not.toHaveBeenCalled();
});

test('discards a late successful result after validation is withdrawn', async () => {
  let resolve: (bytes: Uint8Array<ArrayBuffer>) => void = () => {
    throw new Error('Pending export is missing');
  };
  const pending = new Promise<Uint8Array<ArrayBuffer>>((finish) => {
    resolve = finish;
  });
  vi.mocked(generateCardPdf).mockReturnValueOnce(pending);
  const screen = await render(PdfExport, initialProps);
  const button = screen.getByRole('button', { name: 'Download card PDF' });
  await button.click();
  await screen.rerender({ templatesValid: false });
  resolve(new Uint8Array([1]));
  await expect.element(button).toBeDisabled();
  expect(HTMLAnchorElement.prototype.click).not.toHaveBeenCalled();
  await expect.element(screen.getByRole('link')).not.toBeInTheDocument();
  await screen.rerender({ templatesValid: true });
  await expect.element(button).toBeEnabled();
  await expect.element(screen.getByRole('link')).not.toBeInTheDocument();
});

test('clears obsolete rendering failures when the input changes', async () => {
  vi.mocked(generateCardPdf).mockRejectedValueOnce(new Error('Rendering failed'));
  const screen = await render(PdfExport, initialProps);
  await screen.getByRole('button', { name: 'Download card PDF' }).click();
  await expect.element(screen.getByRole('alert')).toBeVisible();
  await screen.rerender({ gameName: 'Another game' });
  await expect.element(screen.getByRole('alert')).not.toBeInTheDocument();
});

test('clears the previous download if a later generation fails', async () => {
  const screen = await render(PdfExport, initialProps);
  const button = screen.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  const again = screen.getByRole('link', {
    name: 'Download PDF again',
    exact: true,
  });
  await button.click();
  await expect.element(again).toBeVisible();
  vi.mocked(generateCardPdf).mockRejectedValueOnce(new Error('Rendering failed'));
  await button.click();
  await expect.element(screen.getByRole('alert')).toBeVisible();
  await expect.element(again).not.toBeInTheDocument();
  await expect.element(screen.getByRole('status')).toHaveTextContent(/^$/);
});

test('releases the current PDF URL when leaving the export screen', async () => {
  const revoke = vi.spyOn(URL, 'revokeObjectURL');
  const screen = await render(PdfExport, initialProps);
  await screen.getByRole('button', { name: 'Download card PDF', exact: true }).click();
  const again = screen.getByRole('link', {
    name: 'Download PDF again',
    exact: true,
  });
  await expect.element(again).toBeVisible();
  const url = again.element().getAttribute('href') ?? '';
  await screen.unmount();
  expect(revoke).toHaveBeenCalledWith(url);
});
