<script lang="ts">
  import { onDestroy } from 'svelte';
  import {
    createPrintLayout,
    validQrLocale,
    type PrintableCard,
    type PrintSettings,
  } from './printing/layout';
  import { generateCardPdf } from './printing/pdf';
  import { messages } from './locales/en';
  import type { CardTemplates } from './printing/svg-templates';
  import { templateErrorMessage } from './template-previews';

  let {
    cards,
    gameName,
    qrLocale,
    qrColor,
    templates,
    templatesValid,
    settings,
  }: {
    cards: readonly PrintableCard[];
    gameName: string;
    qrLocale: string;
    qrColor: string;
    templates: CardTemplates;
    templatesValid: boolean;
    settings: PrintSettings;
  } = $props();
  const layout = $derived(
    createPrintLayout(settings.cardSize, settings.cardGap),
  );
  // Snapshot card metadata independently of template and settings edits.
  const cardSnapshot = $derived(
    cards.map((item) => ({
      ...item,
      card: { ...item.card },
      collection: { ...item.collection },
    })),
  );
  const exportInput = $derived({
    cards: cardSnapshot,
    gameName: gameName.trim(),
    qrLocale: qrLocale.trim(),
    qrColor,
    templatesValid,
    templates: { ...templates },
    settings: { ...settings },
  });
  let generating = $state(false);
  let failure = $state.raw<{
    readonly input: typeof exportInput;
    readonly message: string;
  } | null>(null);
  let download = $state.raw<{
    readonly url: string;
    readonly input: typeof exportInput;
  } | null>(null);
  const currentDownload = $derived(
    download?.input === exportInput ? download : null,
  );
  let activeGeneration: {
    readonly input: typeof exportInput;
    readonly controller: AbortController;
  } | null = null;
  let disposed = false;

  onDestroy(() => {
    disposed = true;
    activeGeneration?.controller.abort();
  });

  // Cancel the external generation task when the inputs it captured are replaced.
  $effect(() => {
    const input = exportInput;
    return () => {
      if (activeGeneration?.input === input) {
        activeGeneration.controller.abort();
      }
    };
  });

  // Release the object URL when its inputs change, it is replaced, or the screen closes.
  $effect(() => {
    const url = currentDownload?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  });

  async function exportPdf() {
    if (
      generating ||
      cards.length === 0 ||
      !templatesValid ||
      !layout ||
      !validQrLocale(qrLocale)
    )
      return;
    generating = true;
    failure = null;
    download = null;
    const input = exportInput;
    const controller = new AbortController();
    activeGeneration = { input, controller };

    try {
      const { gameName, qrLocale, qrColor } = input;
      const bytes = await generateCardPdf(
        input.cards.map((item) => ({ ...item, gameName, qrLocale, qrColor })),
        input.templates,
        input.settings,
        controller.signal,
      );
      if (disposed) return;
      if (controller.signal.aborted || input !== exportInput) {
        failure = {
          input: exportInput,
          message: messages.pdf.changedDuringGeneration,
        };
        return;
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      download = { url, input };
      const link = document.createElement('a');
      link.href = url;
      link.download = 'hitscraft-cards.pdf';
      link.click();
    } catch (problem) {
      if (!disposed) {
        failure = {
          input: exportInput,
          message:
            controller.signal.aborted || input !== exportInput
              ? messages.pdf.changedDuringGeneration
              : templateErrorMessage(problem),
        };
      }
    } finally {
      activeGeneration = null;
      generating = false;
    }
  }
</script>

<section class="pdf-export" aria-labelledby="pdf-title">
  <h3 id="pdf-title">{messages.pdf.title}</h3>
  {#if layout}
    <p>
      {messages.pdf.instructions(
        layout.cardSize,
        layout.cardsPerSheet,
        settings.duplexMode,
      )}
    </p>
  {/if}
  <button
    type="button"
    disabled={generating ||
      cards.length === 0 ||
      !templatesValid ||
      !layout ||
      !validQrLocale(qrLocale)}
    onclick={exportPdf}
  >
    {generating ? messages.pdf.generating : messages.pdf.download}
  </button>
  <p role="status">
    {generating
      ? messages.pdf.generating
      : currentDownload
        ? messages.pdf.ready
        : ''}
  </p>
  {#if currentDownload}
    <a href={currentDownload.url} download="hitscraft-cards.pdf">
      {messages.pdf.downloadAgain}
    </a>
  {/if}
  {#if failure?.input === exportInput}<p class="error" role="alert">
      {failure.message}
    </p>{/if}
</section>

<style>
  .pdf-export {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface);
  }

  h3 {
    margin: 0 0 0.5rem;
    font-size: 1.125rem;
  }

  p {
    color: var(--muted);
  }

  button {
    min-height: 2.75rem;
    margin-top: 0.75rem;
    padding: 0.625rem 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--accent);
    color: var(--accent-text);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  button:disabled {
    opacity: 0.6;
    cursor: default;
  }
  button:hover:not(:disabled) {
    background: var(--accent-hover, var(--accent));
  }
  a {
    color: var(--accent);
  }
  .error {
    color: var(--danger, #f2a59a);
  }
</style>
