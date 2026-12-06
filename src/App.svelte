<script lang="ts">
  import { CatalogFormatError, parseCatalog, type Catalog } from './catalog';
  import GamesetTable from './GamesetTable.svelte';
  import JsonFormat from './JsonFormat.svelte';
  import { formatNumber, locale, messages } from './locales/en';

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });

  let loaded = $state.raw<{
    readonly name: string;
    readonly catalog: Catalog;
  } | null>(null);
  let error = $state('');
  let reading = $state(false);
  let importId = 0;
  const cardCount = $derived(
    loaded?.catalog.gamesets.reduce(
      (count, gameset) => count + gameset.cards.length,
      0,
    ) ?? 0,
  );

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
  <section class="import-panel" aria-labelledby="import-title">
    <h2 id="import-title">{messages.import.title}</h2>
    <label class="upload-control">
      <input
        type="file"
        accept=".json,application/json"
        onchange={importFile}
      />
      <span>{messages.import.chooseFile}</span>
    </label>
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

  {#if loaded}
    {@const updatedAt = new Date(loaded.catalog.updatedOn * 1000)}
    <section class="catalog" aria-label={messages.catalog.label}>
      <dl class="summary">
        <div>
          <dt>{messages.catalog.collections}</dt>
          <dd>{formatNumber(loaded.catalog.gamesets.length)}</dd>
        </div>
        <div>
          <dt>{messages.catalog.cards}</dt>
          <dd>{formatNumber(cardCount)}</dd>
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

      {#each loaded.catalog.gamesets as gameset (gameset)}
        <GamesetTable {gameset} />
      {:else}
        <p class="empty">{messages.catalog.empty}</p>
      {/each}
    </section>
  {/if}

  <JsonFormat />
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

  .import-status {
    color: var(--muted);
  }

  .upload-control {
    position: relative;
    display: inline-flex;
    justify-self: start;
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
    margin-top: 1.5rem;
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
