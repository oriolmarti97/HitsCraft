import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Collaborators from './Collaborators.svelte';

test('shows a profile and each dated contribution', async () => {
  const screen = await render(Collaborators, {
    people: [
      {
        name: 'Alex Example',
        url: 'https://example.com/alex',
        contributions: [
          { date: 'December 2026', description: 'Translated the interface' },
          {
            date: 'January–February 2027',
            description: 'Improved the templates',
          },
        ],
      },
    ],
  });
  await expect
    .element(screen.getByRole('link', { name: 'Alex Example' }))
    .toHaveAttribute('href', 'https://example.com/alex');
  await expect
    .element(screen.getByText('December 2026', { exact: false }))
    .toBeVisible();
  await expect
    .element(screen.getByText('Improved the templates', { exact: false }))
    .toBeVisible();
});
