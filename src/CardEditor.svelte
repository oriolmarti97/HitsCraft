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
</script>

<details bind:open>
  <summary>{messages.manual.addCard}</summary>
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
      }}
    >
      <label>
        {messages.gameset.number}<input bind:value={number} required />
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
    padding: 0 1.5rem 1rem;
  }
  summary {
    cursor: pointer;
    color: var(--accent);
    font-weight: 650;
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
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--surface-muted);
    color: inherit;
    font: inherit;
  }
  button {
    justify-self: start;
    padding: 0.625rem 1rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--surface-muted);
    color: var(--accent);
    font: inherit;
    cursor: pointer;
  }
</style>
