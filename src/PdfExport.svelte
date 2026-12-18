<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { PrintableCard } from './printing/layout';
  import { generateCardPdf } from './printing/pdf';
  import { messages } from './locales/en';

  let { cards }: { cards: readonly PrintableCard[] } = $props();
  let generating = $state(false);
  let error = $state('');
  let download = $state<{ url: string } | null>(null);
  let disposed = false;

  onDestroy(() => {
    disposed = true;
  });

  // Each object URL is released when replaced or when this screen is closed.
  $effect(() => {
    const url = download?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  });

  async function exportPdf() {
    if (generating || cards.length === 0) return;
    generating = true;
    error = '';
    download = null;
    const snapshot = [...cards];

    try {
      const bytes = await generateCardPdf(snapshot);
      if (disposed) return;
      const blob = new Blob([bytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      download = { url };
      const link = document.createElement('a');
      link.href = url;
      link.download = 'hitscraft-cards.pdf';
      link.click();
    } catch {
      error = messages.pdf.error;
    } finally {
      generating = false;
    }
  }
</script>

<section class="pdf-export" aria-labelledby="pdf-title">
  <h3 id="pdf-title">{messages.pdf.title}</h3>
  <p>{messages.pdf.instructions}</p>
  <button
    type="button"
    disabled={generating || cards.length === 0}
    onclick={exportPdf}
  >
    {generating ? messages.pdf.generating : messages.pdf.download}
  </button>
  <p role="status">
    {generating ? messages.pdf.generating : download ? messages.pdf.ready : ''}
  </p>
  {#if download}
    <a href={download.url} download="hitscraft-cards.pdf">
      {messages.pdf.downloadAgain}
    </a>
  {/if}
  {#if error}<p class="error" role="alert">{error}</p>{/if}
</section>

<style>
  .pdf-export {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: 1rem;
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
    border-radius: 0.5rem;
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
  a {
    color: var(--accent);
  }
  .error {
    color: #ffb8c6;
  }
</style>
