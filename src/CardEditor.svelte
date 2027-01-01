<script lang="ts">
  import type { Card } from './catalog';
  import { messages } from './locales/en';
  let { onAdd }: { onAdd: (card: Card) => void } = $props();
  let number = $state('');
  let spotifyId = $state('');
  let song = $state('');
  let author = $state('');
  let year = $state('');
  let open = $state(false);
  let summary: HTMLElement;
</script>

<details bind:open>
  <summary bind:this={summary}>{messages.manual.addCard}</summary>
  {#if open}<form
      onsubmit={(event) => {
        event.preventDefault();
        if (!number.trim()) return;
        onAdd({
          number: number.trim(),
          spotifyId: spotifyId.trim(),
          song: song.trim(),
          author: author.trim(),
          year: year.trim(),
        });
        number = '';
        spotifyId = '';
        song = '';
        author = '';
        year = '';
        open = false;
        summary.focus();
      }}
    >
      <label>
        {messages.gameset.number}<input
          bind:value={number}
          required
          pattern="\s*\S[\s\S]*"
        />
      </label>
      <p>{messages.manual.numberHelp}</p>
      <label>{messages.gameset.spotify}<input bind:value={spotifyId} /></label>
      <label>{messages.gameset.song}<input bind:value={song} /></label>
      <label>{messages.gameset.author}<input bind:value={author} /></label>
      <label>{messages.gameset.year}<input bind:value={year} /></label>
      <button type="submit">{messages.manual.createCard}</button>
    </form>{/if}
</details>

<style>
  details {
    padding: 0.75rem 1.25rem 1rem;
    border-top: 1px solid var(--border);
  }
  summary {
    cursor: pointer;
    color: var(--accent);
    font-weight: 650;
    letter-spacing: 0.01em;
  }
  form {
    display: grid;
    gap: 0.75rem;
    margin-top: 1rem;
  }
  label {
    display: grid;
    gap: 0.25rem;
  }
  p {
    color: var(--muted);
  }
  input {
    width: 100%;
    max-width: 32rem;
    min-height: 2.75rem;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface-muted);
    color: inherit;
    font: inherit;
  }
  button {
    justify-self: start;
    padding: 0.625rem 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface-muted);
    color: var(--accent);
    font: inherit;
    cursor: pointer;
  }
  button:hover {
    border-color: var(--accent);
    background: var(--surface);
  }
  input:hover {
    border-color: var(--muted);
  }
</style>
