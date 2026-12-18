<script lang="ts">
  import { tick } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import {
    CatalogFormatError,
    parseCatalog,
    type Card,
    type Catalog,
  } from './catalog';
  import GamesetTable from './GamesetTable.svelte';
  import JsonFormat from './JsonFormat.svelte';
  import ReviewTable, {
    type ReviewRow,
    type EditableField,
  } from './ReviewTable.svelte';
  import { formatNumber, locale, messages } from './locales/en';

  type Screen = 'import' | 'selection' | 'review';

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });

  let loaded = $state.raw<{
    readonly name: string;
    readonly catalog: Catalog;
  } | null>(null);
  const selectedCards = new SvelteSet<Card>();
  let reviewRows = $state.raw<readonly ReviewRow[]>([]);
  let screen = $state<Screen>('import');
  let screenHeading = $state<HTMLHeadingElement>();
  let error = $state('');
  let reading = $state(false);
  let importId = 0;
  const allCards = $derived(
    loaded?.catalog.gamesets.flatMap((gameset) => gameset.cards) ?? [],
  );

  async function showScreen(next: Screen) {
    error = '';
    screen = next;
    await tick();
    screenHeading?.focus();
  }

  function updateSelection(cards: readonly Card[], checked: boolean) {
    for (const card of cards) {
      if (checked) {
        selectedCards.add(card);
      } else {
        selectedCards.delete(card);
      }
    }
  }

  function reviewSelection() {
    const previousRows = new Map(reviewRows.map((row) => [row.source, row]));
    reviewRows =
      loaded?.catalog.gamesets.flatMap((gameset) =>
        gameset.cards
          .filter((card) => selectedCards.has(card))
          .map(
            (card) =>
              previousRows.get(card) ?? {
                source: card,
                gameset,
                card: { ...card },
                included: true,
              },
          ),
      ) ?? [];
    void showScreen('review');
  }

  function editReviewCard(source: Card, field: EditableField, value: string) {
    reviewRows = reviewRows.map((row) =>
      row.source === source
        ? { ...row, card: { ...row.card, [field]: value } }
        : row,
    );
  }

  function includeReviewCard(source: Card, included: boolean) {
    reviewRows = reviewRows.map((row) =>
      row.source === source ? { ...row, included } : row,
    );
  }

  async function importFile(
    event: Event & { currentTarget: HTMLInputElement },
  ) {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file) return;

    input.value = '';
    const currentImport = ++importId;
    error = '';
    reading = true;

    try {
      const catalog = parseCatalog(await file.text());

      if (currentImport === importId) {
        loaded = { name: file.name, catalog };
        selectedCards.clear();
        reviewRows = [];
        await showScreen('selection');
      }
    } catch (problem) {
      if (currentImport === importId) {
        if (problem instanceof CatalogFormatError) {
          error =
            problem.field === null
              ? messages.import.invalidJson
              : messages.import.invalidField(problem.field);
        } else {
          error = messages.import.readError;
        }
      }
    } finally {
      if (currentImport === importId) {
        reading = false;
      }
    }
  }
</script>

<header class="site-header">
  <div class="container brand">
    <span class="brand-mark" aria-hidden="true"></span>
    <h1>HitsCraft</h1>
  </div>
</header>

<main class="container">
  {#if screen === 'review' && loaded}
    <section class="catalog" aria-labelledby="review-title">
      <header class="selection-header">
        <h2 id="review-title" tabindex="-1" bind:this={screenHeading}>
          {messages.review.title}
        </h2>
        <button
          type="button"
          class="navigation-control"
          onclick={() => showScreen('selection')}
        >
          {messages.import.backToSelection}
        </button>
      </header>
      <ReviewTable
        rows={reviewRows}
        onEdit={editReviewCard}
        onInclude={includeReviewCard}
      />
    </section>
  {:else if screen === 'selection' && loaded}
    {@const updatedAt = new Date(loaded.catalog.updatedOn * 1000)}
    <section class="catalog" aria-labelledby="selection-title">
      <header class="selection-header">
        <div>
          <h2 id="selection-title" tabindex="-1" bind:this={screenHeading}>
            {messages.selection.title}
          </h2>
          <p class="file-status" role="status">
            {messages.import.opened(loaded.name)}
          </p>
        </div>
        <div class="import-actions">
          <button
            type="button"
            class="navigation-control"
            onclick={() => showScreen('import')}
          >
            {messages.selection.changeFile}
          </button>
          <button
            type="button"
            class="navigation-control primary"
            disabled={selectedCards.size === 0}
            onclick={reviewSelection}
          >
            {messages.review.continue}
          </button>
        </div>
      </header>

      <dl class="summary">
        <div>
          <dt>{messages.catalog.collections}</dt>
          <dd>{formatNumber(loaded.catalog.gamesets.length)}</dd>
        </div>
        <div>
          <dt>{messages.catalog.cards}</dt>
          <dd>{formatNumber(allCards.length)}</dd>
        </div>
        <div>
          <dt>{messages.catalog.updated}</dt>
          <dd>
            {#if Number.isFinite(updatedAt.getTime())}
              <time
                datetime={updatedAt.toISOString()}
                title={String(loaded.catalog.updatedOn)}
              >
                {dateFormatter.format(updatedAt)} UTC
              </time>
            {:else}
              {loaded.catalog.updatedOn}
            {/if}
          </dd>
        </div>
      </dl>

      {#if allCards.length > 0}
        <label class="selection-control">
          <input
            type="checkbox"
            checked={selectedCards.size === allCards.length}
            indeterminate={selectedCards.size > 0 &&
              selectedCards.size < allCards.length}
            onchange={(event) =>
              updateSelection(allCards, event.currentTarget.checked)}
          />
          {messages.selection.all}
        </label>
      {/if}

      {#each loaded.catalog.gamesets as gameset (gameset)}
        <GamesetTable
          {gameset}
          {selectedCards}
          onSelectionChange={updateSelection}
        />
      {:else}
        <p class="empty">{messages.catalog.empty}</p>
      {/each}
    </section>
  {:else}
    <section class="import-panel" aria-labelledby="import-title">
      <h2 id="import-title" tabindex="-1" bind:this={screenHeading}>
        {messages.import.title}
      </h2>
      <div class="import-actions">
        <label class="upload-control">
          <input
            type="file"
            accept=".json,application/json"
            onchange={importFile}
          />
          <span>{messages.import.chooseFile}</span>
        </label>
        {#if loaded}
          <button
            type="button"
            class="navigation-control"
            disabled={reading}
            onclick={() => showScreen('selection')}
          >
            {messages.import.backToSelection}
          </button>
        {/if}
      </div>
      <div class="import-status" role="status">
        {#if reading}
          <p>{messages.import.reading}</p>
        {:else if loaded}
          <p>{messages.import.opened(loaded.name)}</p>
        {/if}
      </div>
      {#if error}
        <p class="error" role="alert">{error}</p>
      {/if}
    </section>

    <JsonFormat />
  {/if}
</main>

<style>
  .container {
    width: min(100% - 2rem, 70rem);
    margin-inline: auto;
  }

  .site-header {
    border-bottom: 1px solid var(--border);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    min-height: 3.75rem;
    font-weight: 750;
    letter-spacing: -0.02em;
  }

  h1 {
    font: inherit;
  }

  .brand-mark {
    width: 1.75rem;
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(
      circle,
      var(--accent) 0 7%,
      var(--accent-text) 8% 19%,
      var(--accent) 20% 39%,
      #a689db 40% 45%,
      var(--accent) 46% 100%
    );
  }

  main {
    padding-block: clamp(2rem, 6vw, 4rem);
  }

  .import-panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.75rem 1.5rem;
    padding: clamp(1rem, 3vw, 1.5rem);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 1rem;
  }

  h2 {
    font-size: 1.25rem;
  }

  .import-status,
  .file-status {
    color: var(--muted);
    overflow-wrap: anywhere;
  }

  .import-actions,
  .selection-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .selection-header {
    justify-content: space-between;
  }

  .navigation-control {
    min-height: 2.75rem;
    padding: 0.625rem 1rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--surface);
    color: var(--accent);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .navigation-control:hover:not(:disabled) {
    border-color: var(--accent);
  }

  .navigation-control:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .navigation-control.primary {
    background: var(--accent);
    color: var(--accent-text);
  }

  .upload-control {
    position: relative;
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0.625rem 1rem;
    border-radius: 0.5rem;
    background: var(--accent);
    color: var(--accent-text);
    cursor: pointer;
    font-weight: 700;
  }

  .upload-control:hover {
    background: #e8dcff;
  }

  .upload-control:focus-within {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
  }

  .upload-control input {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .import-status,
  .error {
    grid-column: 1 / -1;
    overflow-wrap: anywhere;
  }

  .import-status {
    position: absolute;
  }

  .import-status:has(p) {
    position: static;
  }

  .error {
    color: #ffb8c6;
  }

  .empty {
    color: var(--muted);
  }

  .catalog {
    display: grid;
    gap: 1rem;
  }

  .summary {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem 2rem;
    padding: 0.25rem 0;
  }

  .summary dt {
    color: var(--muted);
    font-size: 0.875rem;
  }

  .summary dd {
    font-weight: 650;
  }

  @media (max-width: 37rem) {
    .import-panel {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
