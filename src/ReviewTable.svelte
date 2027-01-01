<script module lang="ts">
  import type { Card, Gameset } from './catalog';

  export type EditableField = 'song' | 'author' | 'year';

  export interface ReviewRow {
    readonly source: Card;
    readonly gameset: Gameset;
    readonly card: Card;
    readonly included: boolean;
  }
</script>

<script lang="ts">
  import { locale, messages } from './locales/en';
  import { spotifyTrackUrl } from './spotify';
  import { classifySongMatch, findDuplicates } from './duplicates';
  import type { PrintableCard } from './printing/layout';
  import { fieldLengths } from './review-statistics';
  import Pagination from './Pagination.svelte';

  let {
    rows,
    onEdit,
    onInclude,
    onExport,
  }: {
    rows: readonly ReviewRow[];
    onEdit: (source: Card, field: EditableField, value: string) => void;
    onInclude: (source: Card, included: boolean) => void;
    onExport: (cards: readonly PrintableCard[]) => void;
  } = $props();

  let showDuplicates = $state(false);
  let duplicatePage = $state(1);
  let reviewedGroups = $state.raw<
    readonly {
      criterion: 'spotify' | 'song';
      label: string;
      sources: readonly Card[];
    }[]
  >([]);
  let statisticsOpen = $state(false);
  const averageFormatter = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  });
  const statistics = $derived(fieldLengths(rows));
  const duplicates = $derived(findDuplicates(rows));
  const duplicateSources = $derived(
    new Set(duplicates.flatMap((group) => group.rows.map((row) => row.source))),
  );

  const fields = [
    { key: 'song', label: messages.gameset.song },
    { key: 'author', label: messages.gameset.author },
    { key: 'year', label: messages.gameset.year },
  ] as const;

  const columns = [
    { key: 'included', label: messages.review.include },
    { key: 'collection', label: messages.review.collection },
    { key: 'number', label: messages.gameset.number },
    ...fields,
    { key: 'spotifyId', label: messages.gameset.spotify },
  ] as const;
  type SortColumn = (typeof columns)[number]['key'];
  type SortDirection = 'ascending' | 'descending';

  const compareText = new Intl.Collator(locale).compare;
  const compareNumeric = new Intl.Collator(locale, { numeric: true }).compare;
  let sort = $state<{ column: SortColumn; direction: SortDirection } | null>(
    null,
  );
  const displayedRows = $derived.by(() => {
    if (!sort) return rows;

    const { column, direction } = sort;
    const compare =
      column === 'number' || column === 'year' ? compareNumeric : compareText;
    const multiplier = direction === 'ascending' ? 1 : -1;

    return [...rows].sort((left, right) => {
      if (column === 'included') {
        return multiplier * (Number(left.included) - Number(right.included));
      }

      const leftValue =
        column === 'collection' ? left.gameset.name : left.card[column];
      const rightValue =
        column === 'collection' ? right.gameset.name : right.card[column];
      return multiplier * compare(leftValue, rightValue);
    });
  });

  function sortBy(column: SortColumn) {
    sort = {
      column,
      direction:
        sort?.column === column && sort.direction === 'ascending'
          ? 'descending'
          : 'ascending',
    };
  }
</script>

<form
  id="review-export"
  onsubmit={(event) => {
    event.preventDefault();
    onExport(
      displayedRows
        .filter((row) => row.included)
        .map((row) => ({ card: row.card, collection: row.gameset })),
    );
  }}
></form>

<div class="review-actions">
  <button
    type="button"
    class="detect-button"
    onclick={() => {
      reviewedGroups = duplicates.map((group) => ({
        criterion: group.criterion,
        label: group.label,
        sources: group.rows.map((row) => row.source),
      }));
      duplicatePage = 1;
      showDuplicates = true;
    }}
  >
    {messages.duplicates.detect}
  </button>
</div>

<details class="duplicate-report" bind:open={statisticsOpen}>
  <summary>{messages.review.statisticsTitle}</summary>
  {#if statisticsOpen}
    <p>{messages.review.statisticsHelp}</p>
    {#each [{ title: messages.review.allRows, values: statistics.all }, { title: messages.review.includedRows, values: statistics.included }] as group (group.title)}
      <h4>{group.title}</h4>
      {#if group.values.length}
        <div class="table-scroll">
          <table aria-label={group.title}>
            <thead>
              <tr>
                <th scope="col">{messages.review.field}</th><th scope="col">
                  {messages.review.minimum}
                </th><th scope="col">{messages.review.maximum}</th><th
                  scope="col"
                >
                  {messages.review.average}
                </th>
              </tr>
            </thead>
            <tbody>
              {#each group.values as field (field.key)}
                <tr>
                  <th scope="row">{field.label}</th><td>{field.min}</td><td>
                    {field.max}
                  </td><td>
                    {averageFormatter.format(field.average)}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}<p>{messages.review.noRows}</p>{/if}
    {/each}
  {/if}
</details>

{#if showDuplicates}
  <section class="duplicate-report" aria-labelledby="duplicate-title">
    <div class="duplicate-header">
      <div>
        <h3 id="duplicate-title">{messages.duplicates.title}</h3>
        <p role="status">
          {duplicates.length > 0
            ? messages.duplicates.found(duplicates.length)
            : messages.duplicates.none}
        </p>
      </div>
      {#if duplicates.length > 0}
        <button
          type="button"
          class="detect-button"
          onclick={() => {
            const sources = new Set(
              duplicates.flatMap((group) =>
                group.rows.slice(1).map((row) => row.source),
              ),
            );
            for (const source of sources) onInclude(source, false);
          }}
        >
          {messages.duplicates.deselect}
        </button>
      {/if}
    </div>
    {#if reviewedGroups.length > 0}
      {@const group = reviewedGroups[duplicatePage - 1]}
      <Pagination
        page={duplicatePage}
        totalPages={reviewedGroups.length}
        label={messages.duplicates.pagination}
        onPageChange={(page) => (duplicatePage = page)}
      />
      <div class="duplicate-group">
        <p>
          {group.criterion === 'spotify'
            ? messages.duplicates.bySpotify
            : messages.duplicates.bySong}: <code>{group.label}</code>
        </p>
        {#if group.criterion === 'song'}
          {@const groupRows = rows.filter((row) =>
            group.sources.includes(row.source),
          )}
          {@const match = classifySongMatch(groupRows)}
          <p>
            {match === 'complete'
              ? messages.duplicates.complete
              : messages.duplicates.partial}
          </p>
        {/if}
        {#each rows.filter( (row) => group.sources.includes(row.source) ) as row (row.source)}
          <label class="duplicate-row">
            <input
              type="checkbox"
              checked={row.included}
              onchange={(event) =>
                onInclude(row.source, event.currentTarget.checked)}
            />
            {messages.duplicates.row(
              displayedRows.indexOf(row) + 1,
              row.card.song,
              row.gameset.name,
              row.gameset.sku,
              row.card.number,
            )}
            {#if group.criterion === 'song'}
              · {row.card.author || messages.duplicates.missing} · {row.card
                .year || messages.duplicates.missing}
            {/if}
          </label>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to focus the horizontally scrollable table.) -->
<div
  class="table-scroll"
  role="region"
  aria-label={messages.review.title}
  tabindex="0"
>
  <table aria-label={messages.review.title}>
    <thead>
      <tr>
        {#each columns as column (column.key)}
          <th
            scope="col"
            aria-sort={sort?.column === column.key ? sort.direction : undefined}
          >
            <button
              type="button"
              class="sort-button"
              onclick={() => sortBy(column.key)}
            >
              <span>{column.label}</span>
              <span class="sort-indicator" aria-hidden="true"></span>
            </button>
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each displayedRows as row, index (row.source)}
        {@const trackUrl = spotifyTrackUrl(row.card.spotifyId)}
        {@const isDuplicate =
          showDuplicates && row.included && duplicateSources.has(row.source)}
        <tr class:duplicate={isDuplicate}>
          <td>
            <input
              type="checkbox"
              checked={row.included}
              aria-label={messages.review.includeLabel(row.card.number)}
              aria-describedby={`review-collection-${index}`}
              onchange={(event) =>
                onInclude(row.source, event.currentTarget.checked)}
            />
          </td>
          <td class="collection" id={`review-collection-${index}`}>
            {row.gameset.name}<br /><code>{row.gameset.sku}</code>
          </td>
          <th scope="row">
            <code>{row.card.number}</code>
            {#if isDuplicate}
              <span class="duplicate-label">{messages.duplicates.label}</span>
            {/if}
          </th>
          {#each fields as field (field.key)}
            <td>
              <input
                type="text"
                class:year={field.key === 'year'}
                aria-label={messages.review.fieldLabel(
                  field.label,
                  row.card.number,
                )}
                aria-describedby={`review-collection-${index}`}
                value={row.card[field.key]}
                oninput={(event) =>
                  onEdit(row.source, field.key, event.currentTarget.value)}
              />
            </td>
          {/each}
          <td>
            {#if trackUrl}
              <a href={trackUrl} target="_blank" rel="noopener noreferrer">
                <code>{row.card.spotifyId}</code>
              </a>
            {:else}
              <code>{row.card.spotifyId}</code>
            {/if}
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  summary {
    font-weight: 650;
    cursor: pointer;
    color: var(--accent);
  }
  .review-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    align-items: center;
  }
  .detect-button {
    justify-self: start;
    min-height: 2.75rem;
    padding: 0.625rem 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.375rem);
    background: var(--surface);
    color: var(--accent);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .detect-button:hover {
    border-color: var(--accent);
    background: var(--surface-muted);
  }

  .detect-button:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .duplicate-report {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.375rem);
    background: var(--surface);
    overflow-wrap: anywhere;
  }

  .duplicate-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  h3 {
    margin: 0 0 0.5rem;
    font-size: 1.125rem;
    letter-spacing: -0.015em;
  }

  .duplicate-group {
    margin-top: 1rem;
  }

  .duplicate-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-block: 0.5rem;
  }

  .table-scroll {
    min-width: 0;
    overflow-x: auto;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.375rem);
  }

  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
  }

  thead {
    background: var(--surface-muted);
    color: var(--muted);
    font-size: 0.875rem;
    letter-spacing: 0.02em;
  }

  .sort-button {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 1.5rem;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  .sort-button:hover,
  th[aria-sort] .sort-button {
    color: var(--accent);
  }

  .sort-indicator {
    display: grid;
    gap: 2px;
  }

  .sort-indicator::before,
  .sort-indicator::after {
    border-inline: 0.2rem solid transparent;
    content: '';
  }

  .sort-indicator::before {
    border-bottom: 0.25rem solid currentColor;
  }

  .sort-indicator::after {
    border-top: 0.25rem solid currentColor;
  }

  th[aria-sort='ascending'] .sort-indicator::after,
  th[aria-sort='descending'] .sort-indicator::before {
    opacity: 0.35;
  }

  th,
  td {
    padding: 0.625rem 0.75rem;
    border-bottom: 1px solid var(--border);
    white-space: nowrap;
    vertical-align: middle;
  }

  tbody tr:hover {
    background: var(--surface-muted);
  }

  tr.duplicate {
    background: color-mix(in srgb, var(--accent) 9%, var(--surface));
  }

  tr.duplicate td:first-child {
    box-shadow: inset 3px 0 var(--accent);
  }

  .duplicate-label {
    display: block;
    margin-top: 0.25rem;
    color: var(--accent);
    font-size: 0.875rem;
    font-weight: 650;
  }

  .collection {
    min-width: 10rem;
    max-width: 16rem;
    white-space: normal;
    overflow-wrap: anywhere;
  }

  .collection code {
    color: var(--muted);
  }

  input[type='text'] {
    width: 100%;
    min-width: 12rem;
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.375rem);
    background: var(--surface-muted);
    color: inherit;
    font: inherit;
  }

  input.year {
    min-width: 5rem;
    width: 5rem;
  }

  a,
  tbody th {
    color: var(--accent);
  }

  input[type='text']:hover {
    border-color: var(--accent);
  }
</style>
