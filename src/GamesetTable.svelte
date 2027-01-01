<script lang="ts">
  import type { Card, Gameset } from './catalog';
  import { locale, messages } from './locales/en';
  import { spotifyTrackUrl } from './spotify';
  import CardEditor from './CardEditor.svelte';

  const columns = [
    { key: 'selected', label: messages.selection.column },
    { key: 'number', label: messages.gameset.number },
    { key: 'song', label: messages.gameset.song },
    { key: 'author', label: messages.gameset.author },
    { key: 'year', label: messages.gameset.year },
    { key: 'spotifyId', label: messages.gameset.spotify },
  ] as const;

  type SortColumn = (typeof columns)[number]['key'];
  type SortDirection = 'ascending' | 'descending';

  const compareText = new Intl.Collator(locale).compare;
  const compareNumeric = new Intl.Collator(locale, { numeric: true }).compare;

  let {
    gameset,
    selectedCards,
    onSelectionChange,
    onAddCard,
  }: {
    gameset: Gameset;
    selectedCards: ReadonlySet<Card>;
    onSelectionChange: (cards: readonly Card[], checked: boolean) => void;
    onAddCard: (card: Card) => void;
  } = $props();
  const headingId = $props.id();
  let sort = $state<{ column: SortColumn; direction: SortDirection } | null>(
    null,
  );
  const selectedCount = $derived(
    gameset.cards.reduce(
      (count, card) => count + Number(selectedCards.has(card)),
      0,
    ),
  );
  const displayedCards = $derived.by(() => {
    if (!sort) return gameset.cards;

    const { column, direction } = sort;
    const compare =
      column === 'number' || column === 'year' ? compareNumeric : compareText;
    const multiplier = direction === 'ascending' ? 1 : -1;

    return [...gameset.cards].sort((left, right) => {
      const order =
        column === 'selected'
          ? Number(selectedCards.has(left)) - Number(selectedCards.has(right))
          : compare(left[column], right[column]);

      return multiplier * order;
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

<section class="gameset">
  <header>
    <div>
      <h3 id={headingId}>{gameset.name}</h3>
      <dl>
        <div>
          <dt>{messages.gameset.sku}</dt>
          <dd><code>{gameset.sku}</code></dd>
        </div>
        <div>
          <dt>{messages.gameset.language}</dt>
          <dd>{gameset.language}</dd>
        </div>
      </dl>
    </div>
    <div class="actions">
      {#if gameset.cards.length > 0}
        <label class="selection-control">
          <input
            type="checkbox"
            aria-label={messages.selection.collectionLabel(gameset.name)}
            checked={selectedCount === gameset.cards.length}
            indeterminate={selectedCount > 0 &&
              selectedCount < gameset.cards.length}
            onchange={(event) =>
              onSelectionChange(gameset.cards, event.currentTarget.checked)}
          />
          {messages.selection.collection}
        </label>
      {/if}
      <span class="count">{messages.gameset.count(gameset.cards.length)}</span>
    </div>
  </header>

  {#if gameset.cards.length > 0}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex (Keyboard users need to focus the horizontally scrollable table in browsers that do not focus scroll containers automatically.) -->
    <div
      class="table-scroll"
      role="region"
      aria-labelledby={headingId}
      tabindex="0"
    >
      <table aria-labelledby={headingId}>
        <thead>
          <tr>
            {#each columns as column (column.key)}
              <th
                scope="col"
                class:selection-cell={column.key === 'selected'}
                aria-sort={sort?.column === column.key
                  ? sort.direction
                  : undefined}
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
          {#each displayedCards as card (card)}
            {@const trackUrl = spotifyTrackUrl(card.spotifyId)}
            <tr>
              <td class="selection-cell">
                <input
                  type="checkbox"
                  aria-label={messages.selection.cardLabel(
                    card.song,
                    card.number,
                  )}
                  checked={selectedCards.has(card)}
                  onchange={(event) =>
                    onSelectionChange([card], event.currentTarget.checked)}
                />
              </td>
              <th scope="row"><code>{card.number}</code></th>
              <td class="song">{card.song}</td>
              <td>{card.author}</td>
              <td class="single-line">{card.year}</td>
              <td class="single-line">
                {#if trackUrl}
                  <a href={trackUrl} target="_blank" rel="noopener noreferrer">
                    <code>{card.spotifyId}</code>
                  </a>
                {:else}
                  <code>{card.spotifyId}</code>
                {/if}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p class="empty">{messages.gameset.empty}</p>
  {/if}
  <CardEditor onAdd={onAddCard} />
</section>

<style>
  .gameset {
    min-width: 0;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.375rem);
  }

  header {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0.75rem 1rem;
    padding: 1rem clamp(1rem, 3vw, 1.5rem);
    border-bottom: 1px solid var(--border);
    overflow-wrap: anywhere;
  }

  h3 {
    margin: 0;
    font-size: 1.2rem;
    line-height: 1.3;
    letter-spacing: -0.02em;
  }

  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 1.25rem;
    margin-top: 0.375rem;
    color: var(--muted);
    font-size: 0.875rem;
  }

  dl div {
    display: flex;
    flex-wrap: wrap;
    column-gap: 0.375rem;
  }

  dt {
    font-weight: 650;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.625rem 1rem;
  }

  .count {
    padding: 0.125rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    color: var(--accent);
    white-space: nowrap;
    font-size: 0.875rem;
  }

  .table-scroll {
    overflow-x: auto;
    border-radius: 0;
  }

  table {
    width: 100%;
    min-width: 43rem;
    border-collapse: collapse;
    text-align: left;
    overflow-wrap: anywhere;
  }

  thead {
    color: var(--muted);
    background: var(--surface-muted);
    font-size: 0.875rem;
    letter-spacing: 0.025em;
  }

  thead,
  .single-line {
    white-space: nowrap;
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
  th[aria-sort] .sort-button,
  a {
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
    padding: 0.625rem 0.875rem;
    border-top: 1px solid var(--border);
    vertical-align: top;
  }

  tbody tr:hover {
    background: var(--surface-muted);
  }

  tr > :first-child {
    padding-left: clamp(1rem, 3vw, 1.5rem);
  }

  .selection-cell {
    width: 1%;
    text-align: center;
  }

  tbody th {
    color: var(--accent);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }

  .song {
    font-weight: 650;
    color: var(--accent);
  }

  .empty {
    padding: 0 1.5rem 1.125rem;
    color: var(--muted);
  }
</style>
