<script lang="ts">
  import type { Gameset } from './catalog';
  import { messages } from './locales/en';

  let { gameset }: { gameset: Gameset } = $props();
  const headingId = $props.id();
</script>

<section class="gameset">
  <header>
    <div>
      <h2 id={headingId}>{gameset.name}</h2>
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
    <span class="count">{messages.gameset.count(gameset.cards.length)}</span>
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
            <th scope="col">{messages.gameset.number}</th>
            <th scope="col">{messages.gameset.song}</th>
            <th scope="col">{messages.gameset.author}</th>
            <th scope="col">{messages.gameset.year}</th>
            <th scope="col">{messages.gameset.spotify}</th>
          </tr>
        </thead>
        <tbody>
          {#each gameset.cards as card (card)}
            <tr>
              <th scope="row"><code>{card.number}</code></th>
              <td class="song">{card.song}</td>
              <td>{card.author}</td>
              <td>{card.year}</td>
              <td><code>{card.spotifyId}</code></td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {:else}
    <p class="empty">{messages.gameset.empty}</p>
  {/if}
</section>

<style>
  .gameset {
    min-width: 0;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: 1rem;
  }

  header {
    display: flex;
    justify-content: space-between;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 0.75rem 1rem;
    padding: 1.125rem clamp(1rem, 3vw, 1.5rem);
    overflow-wrap: anywhere;
  }

  h2 {
    font-size: 1.25rem;
    line-height: 1.3;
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

  .count {
    padding: 0.125rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: 1rem;
    color: var(--accent);
    white-space: nowrap;
    font-size: 0.875rem;
  }

  .table-scroll {
    overflow-x: auto;
    border-radius: 0 0 1rem 1rem;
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
  }

  th,
  td {
    padding: 0.75rem 1rem;
    border-top: 1px solid var(--border);
    vertical-align: top;
  }

  tr > :first-child {
    padding-left: clamp(1rem, 3vw, 1.5rem);
  }

  tbody th {
    color: var(--accent);
    font-weight: 500;
  }

  .song {
    font-weight: 650;
  }

  .empty {
    padding: 0 1.5rem 1.125rem;
    color: var(--muted);
  }
</style>
