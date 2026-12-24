<script lang="ts">
  import { messages } from './locales/en';

  let {
    page,
    totalPages,
    label,
    onPageChange,
  }: {
    page: number;
    totalPages: number;
    label: string;
    onPageChange: (page: number) => void;
  } = $props();
  const id = $props.id();
</script>

<nav aria-label={label}>
  <button
    type="button"
    aria-label={messages.pagination.first}
    title={messages.pagination.first}
    disabled={page <= 1}
    onclick={() => onPageChange(1)}
  >
    <span aria-hidden="true">«</span>
  </button>
  <button
    type="button"
    aria-label={messages.pagination.previous}
    title={messages.pagination.previous}
    disabled={page <= 1}
    onclick={() => onPageChange(page - 1)}
  >
    <span aria-hidden="true">‹</span>
  </button>
  <form
    onsubmit={(event) => {
      event.preventDefault();
      const value = new FormData(event.currentTarget).get('page');
      const target = typeof value === 'string' ? Number(value) : Number.NaN;
      if (Number.isInteger(target) && target >= 1 && target <= totalPages) {
        onPageChange(target);
      }
    }}
  >
    <label for={id}>{messages.pagination.page}</label>
    <input
      {id}
      type="number"
      name="page"
      min="1"
      max={totalPages}
      step="1"
      required
      value={page}
    />
    <span>{messages.pagination.of(totalPages)}</span>
    <button type="submit">{messages.pagination.go}</button>
  </form>
  <button
    type="button"
    aria-label={messages.pagination.next}
    title={messages.pagination.next}
    disabled={page >= totalPages}
    onclick={() => onPageChange(page + 1)}
  >
    <span aria-hidden="true">›</span>
  </button>
  <button
    type="button"
    aria-label={messages.pagination.last}
    title={messages.pagination.last}
    disabled={page >= totalPages}
    onclick={() => onPageChange(totalPages)}
  >
    <span aria-hidden="true">»</span>
  </button>
</nav>

<style>
  nav,
  form {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  nav {
    margin-block: 0.75rem;
  }
  label,
  span {
    color: var(--muted);
  }
  button,
  input {
    min-height: 2.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface);
    color: inherit;
    font: inherit;
  }
  button {
    min-width: 2.75rem;
    padding: 0.5rem;
    cursor: pointer;
  }
  button:hover:not(:disabled) {
    border-color: var(--accent);
  }
  button:disabled {
    opacity: 0.6;
    cursor: default;
  }
  input:hover {
    border-color: var(--muted);
  }
  button:active:not(:disabled) {
    background: var(--surface-muted);
  }
  button span {
    color: inherit;
    font-size: 1.5rem;
    line-height: 1;
  }
  input {
    width: 5rem;
    min-width: 0;
    padding: 0.5rem;
    background: var(--surface-muted);
  }
</style>
