<script lang="ts">
  import type { Gameset } from './catalog';
  import { messages } from './locales/en';

  let { onAdd }: { onAdd: (gameset: Gameset) => void } = $props();
  let name = $state('');
  let sku = $state('');
  let language = $state('');
  let open = $state(false);
  let summary: HTMLElement;
</script>

<details bind:open>
  <summary bind:this={summary}>{messages.manual.addCollection}</summary>
  {#if open}<form
      onsubmit={(event) => {
        event.preventDefault();
        if (!name.trim() || !sku.trim()) return;
        onAdd({
          name: name.trim(),
          sku: sku.trim(),
          language: language.trim(),
          cards: [],
        });
        name = '';
        sku = '';
        language = '';
        open = false;
        summary.focus();
      }}
    >
      <label>
        {messages.manual.collectionName}<input
          bind:value={name}
          required
          pattern="\s*\S[\s\S]*"
        />
      </label>
      <label>
        {messages.gameset.sku}<input
          bind:value={sku}
          required
          pattern="\s*\S[\s\S]*"
        />
      </label>
      <p>{messages.manual.skuHelp}</p>
      <label>{messages.gameset.language}<input bind:value={language} /></label>
      <button type="submit">{messages.manual.createCollection}</button>
    </form>{/if}
</details>

<style>
  details {
    padding: 1rem 1.125rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface);
  }
  summary {
    cursor: pointer;
    font-weight: 650;
    color: var(--accent);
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
  input:hover {
    border-color: var(--muted);
  }
  button:hover {
    border-color: var(--accent);
    background: var(--surface);
  }
</style>
