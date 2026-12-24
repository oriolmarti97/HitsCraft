<script lang="ts">
  import type { CardTemplates } from './printing/svg-templates';
  import {
    templatePresets,
    type TemplatePreset,
  } from './printing/template-presets';
  import type { TemplatePreview } from './template-previews';
  import { messages } from './locales/en';

  let {
    templates,
    preset,
    previews,
    onPresetChange,
    onChange,
  }: {
    templates: CardTemplates;
    preset: TemplatePreset;
    previews: Readonly<Record<keyof CardTemplates, TemplatePreview>>;
    onPresetChange: (preset: TemplatePreset) => void;
    onChange: (face: keyof CardTemplates, value: string) => void;
  } = $props();
  const faces = ['information', 'qr'] as const;
  const id = $props.id();
</script>

<section class="templates" aria-label={messages.templates.title}>
  <div class="preset-picker">
    <label for={`${id}-preset`}>{messages.templates.preset}</label>
    <select
      id={`${id}-preset`}
      value={preset.id}
      aria-describedby={`${id}-preset-help`}
      onchange={(event) => {
        const selected = templatePresets.find(
          (item) => item.id === event.currentTarget.value,
        );
        if (selected) onPresetChange(selected);
      }}
    >
      {#each templatePresets as item (item.id)}
        <option value={item.id}>{messages.templates.presets[item.id]}</option>
      {/each}
    </select>
    <p id={`${id}-preset-help`}>{messages.templates.presetHelp}</p>
  </div>
  <p>{messages.templates.instructions}</p>
  <section class="placeholder-guide" aria-labelledby={`${id}-placeholders`}>
    <h4 id={`${id}-placeholders`}>{messages.templates.placeholderTitle}</h4>
    <p>{messages.templates.placeholderHelp}</p>
    <table>
      <thead>
        <tr>
          <th scope="col">{messages.templates.placeholderColumn}</th><th
            scope="col"
          >
            {messages.templates.replacementColumn}
          </th>
        </tr>
      </thead>
      <tbody>
        {#each messages.templates.placeholders as placeholder (placeholder.token)}
          <tr>
            <th scope="row"><code>{placeholder.token}</code></th><td>
              {placeholder.description}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </section>
  <details class="advanced-guide">
    <summary>{messages.templates.advancedTitle}</summary>
    <h4>{messages.templates.wrappingTitle}</h4>
    <p>{messages.templates.wrappingHelp}</p>
    <pre><code>{messages.templates.wrappingExample}</code></pre>
    <h4>{messages.templates.calculationsTitle}</h4>
    <p>{messages.templates.advancedHelp}</p>
    <ul>
      {#each messages.templates.advancedExamples as example (example.code)}
        <li>{example.description} <code>{example.code}</code></li>
      {/each}
    </ul>
  </details>
  <div class="faces">
    {#each faces as face (face)}
      {@const preview = previews[face]}
      <section class="face" aria-labelledby={`${id}-${face}`}>
        <label id={`${id}-${face}`} for={`${id}-${face}-code`}>
          {messages.templates.faces[face]}
        </label>
        <textarea
          id={`${id}-${face}-code`}
          value={templates[face]}
          spellcheck="false"
          rows="16"
          oninput={(event) => onChange(face, event.currentTarget.value)}
        ></textarea>
        {#if preview.ok}
          <img
            src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(preview.svg)}`}
            alt={messages.templates.editorPreview(face)}
            width="300"
            height="300"
          />
        {:else}
          <p class="error">{preview.error}</p>
        {/if}
        <button
          type="button"
          onclick={() => onChange(face, preset.templates[face])}
        >
          {messages.templates.reset}
        </button>
      </section>
    {/each}
  </div>
</section>

<style>
  .templates {
    min-width: 0;
  }
  p {
    color: var(--muted);
    margin-block: 0.5rem;
    overflow-wrap: anywhere;
  }
  .faces {
    display: grid;
    gap: 1rem;
  }
  .preset-picker {
    display: grid;
    gap: 0.5rem;
    margin-block: 1rem;
  }
  select {
    width: 100%;
    max-width: 24rem;
    min-height: 2.75rem;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface);
    color: inherit;
    font: inherit;
  }
  .placeholder-guide,
  .advanced-guide {
    margin-block: 1rem;
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface);
  }
  summary {
    font-weight: 650;
    cursor: pointer;
  }
  .advanced-guide h4 {
    margin-top: 1rem;
  }
  .advanced-guide ul {
    padding-left: 1.5rem;
    margin-bottom: 0;
  }
  .advanced-guide pre {
    overflow-x: auto;
    padding: 0.75rem;
    border-radius: 0.375rem;
    background: var(--surface-muted);
    border-left: 2px solid var(--accent);
    font-size: 0.875rem;
  }
  .advanced-guide li {
    margin-block: 0.75rem;
    overflow-wrap: anywhere;
  }
  h4 {
    margin: 0;
    font-size: 1rem;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    text-align: left;
    font-size: 0.875rem;
  }
  th,
  td {
    padding: 0.625rem 0.5rem;
    border-bottom: 1px solid var(--border);
    vertical-align: top;
  }
  th {
    color: var(--accent);
  }
  td {
    overflow-wrap: anywhere;
  }
  tbody th {
    width: 1%;
    white-space: nowrap;
    font-weight: 500;
  }
  tbody tr:last-child > * {
    border-bottom: 0;
  }
  .face {
    display: grid;
    align-content: start;
    gap: 0.75rem;
    min-width: 0;
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface);
  }
  label {
    font-weight: 650;
  }
  textarea {
    width: 100%;
    min-width: 0;
    resize: vertical;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface-muted);
    color: inherit;
    font:
      0.875rem/1.5 ui-monospace,
      monospace;
  }
  button {
    justify-self: start;
    min-height: 2.75rem;
    padding: 0.5rem 1rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--surface-muted);
    color: var(--accent);
    font: inherit;
    cursor: pointer;
  }
  button:hover {
    border-color: var(--accent);
    background: var(--surface);
  }
  select:hover,
  textarea:hover {
    border-color: var(--muted);
  }
  img {
    width: min(100%, 20rem);
    height: auto;
    aspect-ratio: 1;
    background: white;
    justify-self: center;
  }
  .error {
    color: var(--danger, #f2a59a);
  }
  @media (min-width: 55rem) {
    .faces {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
