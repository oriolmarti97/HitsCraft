import { expect, test } from 'vitest';
import { render } from 'vitest-browser-svelte';
import App from './App.svelte';
import { parseCatalog } from './catalog';

test('shows a valid JSON example in the format guide', async () => {
  const screen = await render(App);
  const guide = screen.getByRole('region', { name: 'JSON format' });

  await expect.element(guide).toBeVisible();
  const example = guide.element().querySelector('pre code')?.textContent;
  const catalog = parseCatalog(example ?? '');

  expect(catalog.gamesets[0]?.cards).toHaveLength(1);
});

test('preserves the displayed catalog when a subsequent import is malformed', async () => {
  const screen = await render(App);
  const input = screen.getByLabelText('Choose JSON file');

  await input.upload(
    new File(['{"updated_on":0,"gamesets":[]}'], 'empty.json', {
      type: 'application/json',
    }),
  );
  await expect
    .element(screen.getByText('This file contains no collections.'))
    .toBeVisible();
  await expect
    .element(screen.getByRole('checkbox', { name: 'Select all' }))
    .not.toBeInTheDocument();

  await screen.getByRole('button', { name: 'Change file' }).click();
  await input.upload(
    new File(['{'], 'malformed.json', { type: 'application/json' }),
  );

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('The file does not contain valid JSON.');
  await expect
    .element(screen.getByRole('status'))
    .toHaveTextContent('empty.json');
  await screen.getByRole('button', { name: 'Back to selection' }).click();
  await expect
    .element(screen.getByText('This file contains no collections.'))
    .toBeVisible();
});

test('preserves selection after a failed import and clears it after a successful import', async () => {
  const screen = await render(App);
  const input = screen.getByLabelText('Choose JSON file');
  const example =
    screen
      .getByRole('region', { name: 'JSON format' })
      .element()
      .querySelector('pre code')?.textContent ?? '';
  const card = screen.getByRole('checkbox', {
    name: 'Select Example Song, card 00001',
  });

  await input.upload(
    new File([example], 'catalog.json', {
      type: 'application/json',
    }),
  );
  await card.click();
  await expect.element(card).toBeChecked();

  await screen.getByRole('button', { name: 'Change file' }).click();
  await input.upload(
    new File(['{'], 'malformed.json', { type: 'application/json' }),
  );

  await expect
    .element(screen.getByRole('alert'))
    .toHaveTextContent('The file does not contain valid JSON.');
  await expect
    .element(screen.getByRole('status'))
    .toHaveTextContent('catalog.json');
  await expect.element(card).not.toBeInTheDocument();
  await screen.getByRole('button', { name: 'Back to selection' }).click();
  await expect.element(card).toBeChecked();

  await screen.getByRole('button', { name: 'Change file' }).click();
  await input.upload(
    new File([example], 'replacement.json', { type: 'application/json' }),
  );
  await expect
    .element(screen.getByRole('status'))
    .toHaveTextContent('replacement.json');
  await expect.element(card).not.toBeChecked();
});
