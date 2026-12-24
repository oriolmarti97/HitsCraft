<script lang="ts">
  import { messages } from './locales/en';

  const headingId = $props.id();
  const example = JSON.stringify(
    {
      updated_on: 1795161861,
      gamesets: [
        {
          sku: 'example01',
          gameset_data: {
            gameset_language: messages.format.language,
            gameset_name: messages.format.collection,
            cards: [
              {
                CardNumber: '00001',
                Spotify: 'abcdefghijklmnopqrstuv',
                HitsCraftData: {
                  song: messages.format.song,
                  author: messages.format.author,
                  year: '2025',
                },
              },
            ],
          },
        },
      ],
    },
    null,
    2,
  );
</script>

<section class="format" aria-labelledby={headingId}>
  <h2 id={headingId}>{messages.format.title}</h2>
  <p>{messages.format.description}</p>
  <pre><code>{example}</code></pre>
</section>

<style>
  .format {
    min-width: 0;
    margin-top: 1.5rem;
    padding: clamp(1rem, 3vw, 1.5rem);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    border-top: 2px solid var(--accent);
  }

  h2 {
    font-size: 1.25rem;
  }

  p {
    margin-block: 0.5rem 1rem;
    color: var(--muted);
  }

  pre {
    margin: 0;
    padding: clamp(0.625rem, 2.5vw, 1rem);
    border: 1px solid var(--border);
    border-radius: var(--radius, 0.25rem);
    background: var(--surface-muted);
    font-size: 0.875rem;
    overflow-x: auto;
  }
</style>
