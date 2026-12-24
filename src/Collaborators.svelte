<script lang="ts">
  import type { Collaborator } from './collaborators';
  import { messages } from './locales/en';

  let { people }: { people: readonly Collaborator[] } = $props();
</script>

{#if people.length === 0}
  <p>{messages.information.noCollaborators}</p>
{:else}
  <ul class="people">
    {#each people as person (person)}
      <li class="person">
        <h3>
          <a href={person.url} target="_blank" rel="noopener noreferrer">
            {person.name}
          </a>
        </h3>
        <ul class="contributions">
          {#each person.contributions as contribution (contribution)}
            <li>
              <span class="date">{contribution.date}</span> — {contribution.description}
            </li>
          {/each}
        </ul>
      </li>
    {/each}
  </ul>
{/if}

<style>
  .people {
    display: grid;
    gap: 0;
    padding: 0;
    margin: 0;
    list-style: none;
  }
  .person {
    padding: 1rem 0;
    border-bottom: 1px solid var(--border);
  }
  h3 {
    margin: 0 0 0.75rem;
    font-size: 1rem;
  }
  a {
    color: var(--accent);
    overflow-wrap: anywhere;
  }
  .contributions {
    padding-left: 1.25rem;
    margin: 0;
  }
  .contributions li::marker {
    color: var(--accent);
  }
  .contributions li + li {
    margin-top: 0.5rem;
  }
  .date {
    color: var(--muted);
  }
</style>
