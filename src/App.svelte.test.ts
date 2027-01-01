import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import App from './App.svelte';
import { parseCatalog } from './catalog';

test('opens footer information without losing the selected cards', async () => {
  const screen = await render(App);
  const example =
    screen.getByRole('region', { name: 'JSON format' }).element().querySelector('pre code')?.textContent ?? '';
  await screen
    .getByLabelText('Choose JSON file')
    .upload(new File([example], 'catalog.json', { type: 'application/json' }));
  const card = screen.getByRole('checkbox', {
    name: 'Select Example Song, card 00001',
  });
  await card.click();

  await screen.getByRole('button', { name: 'License', exact: true }).click();
  await expect.element(screen.getByRole('dialog', { name: 'License' })).toBeVisible();
  await expect
    .element(
      screen.getByRole('heading', {
        name: '13. Remote Network Interaction; Use with the GNU General Public License.',
      }),
    )
    .toBeVisible();
  await expect.element(screen.getByText('END OF TERMS AND CONDITIONS')).toBeVisible();
  await expect
    .element(
      screen.getByRole('link', {
        name: 'GNU AGPL on the Free Software Foundation website',
      }),
    )
    .toHaveAttribute('href', 'https://www.gnu.org/licenses/licenses.html#AGPL');
  await screen.getByRole('button', { name: 'Close' }).click();
  await screen.getByRole('button', { name: 'Collaborators', exact: true }).click();
  await expect.element(screen.getByRole('dialog', { name: 'Collaborators' })).toBeVisible();
  await expect.element(screen.getByText('No collaborators listed yet.')).toBeVisible();
  await screen.getByRole('button', { name: 'Close' }).click();
  await expect.element(card).toBeChecked();

  await screen.getByRole('button', { name: 'Help', exact: true }).click();
  await expect.element(screen.getByRole('dialog', { name: 'Help' })).toBeVisible();
  await expect.element(screen.getByRole('heading', { name: 'Getting a JSON file' })).toBeVisible();
  await expect.element(screen.getByRole('heading', { name: 'QR code URLs' })).toBeVisible();
  await expect.element(screen.getByText('https://www.hitstergame.com/{locale}/{collection}/{cardnum}')).toBeVisible();
  await expect
    .element(screen.getByRole('link', { name: 'Hitster gameset database (JSON)' }))
    .toHaveAttribute('href', 'https://hitster.jumboplay.com/hitster-assets/gameset_database.json');
  await expect
    .element(screen.getByRole('link', { name: 'HitsCraftJSON on GitHub' }))
    .toHaveAttribute('href', 'https://github.com/oriolmarti97/HitsCraftJSON');
  await expect.element(screen.getByRole('heading', { name: 'Editing card templates' })).toBeVisible();
  await expect.element(screen.getByRole('heading', { name: 'Contributing' })).toBeVisible();
  await screen.getByRole('button', { name: 'Close' }).click();
  await screen.getByRole('button', { name: 'About', exact: true }).click();
  await expect.element(screen.getByRole('dialog', { name: 'About' })).toBeVisible();
  await expect
    .element(
      screen.getByText(
        'HitsCraft creates custom printable music cards designed for use with the official Hitster app.',
        { exact: false },
      ),
    )
    .toBeVisible();
  await expect
    .element(
      screen.getByText('Editing the printed song information does not change the track opened by the QR code.', {
        exact: false,
      }),
    )
    .toBeVisible();
  await screen.getByRole('button', { name: 'Close' }).click();
  await expect.element(card).toBeChecked();
  await expect
    .element(screen.getByRole('link', { name: 'GitHub' }))
    .toHaveAttribute('href', 'https://github.com/oriolmarti97/HitsCraft');
});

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
  await expect.element(screen.getByText('This file contains no collections.')).toBeVisible();
  await expect.element(screen.getByRole('checkbox', { name: 'Select all' })).not.toBeInTheDocument();

  await screen.getByRole('button', { name: 'Change file' }).click();
  await input.upload(new File(['{'], 'malformed.json', { type: 'application/json' }));

  await expect.element(screen.getByRole('alert')).toHaveTextContent('The file does not contain valid JSON.');
  await expect.element(screen.getByRole('status')).toHaveTextContent('empty.json');
  await screen.getByRole('button', { name: 'Back to selection' }).click();
  await expect.element(screen.getByText('This file contains no collections.')).toBeVisible();
});

test('preserves selection after a failed import and clears it after a successful import', async () => {
  const screen = await render(App);
  const input = screen.getByLabelText('Choose JSON file');
  const example =
    screen.getByRole('region', { name: 'JSON format' }).element().querySelector('pre code')?.textContent ?? '';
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
  await input.upload(new File(['{'], 'malformed.json', { type: 'application/json' }));

  await expect.element(screen.getByRole('alert')).toHaveTextContent('The file does not contain valid JSON.');
  await expect.element(screen.getByRole('status')).toHaveTextContent('catalog.json');
  await expect.element(card).not.toBeInTheDocument();
  await screen.getByRole('button', { name: 'Back to selection' }).click();
  await expect.element(card).toBeChecked();

  await screen.getByRole('button', { name: 'Change file' }).click();
  await input.upload(new File([example], 'replacement.json', { type: 'application/json' }));
  await expect.element(screen.getByRole('status')).toHaveTextContent('replacement.json');
  await expect.element(card).not.toBeChecked();
});

test('keeps the active sort and keyboard focus when adding a card to a sorted collection', async () => {
  const screen = await render(App);
  const example = screen.getByRole('region', { name: 'JSON format' }).element().querySelector('pre code')?.textContent;
  await screen.getByLabelText('Choose JSON file').upload(new File([example ?? ''], 'songs.json'));
  const table = screen.getByRole('table', { name: 'Example Collection' });
  await table.getByRole('button', { name: 'Song', exact: true }).click();
  const add = screen.getByText('Add card', { exact: true });
  await add.click();
  await screen.getByRole('textbox', { name: 'Card number', exact: true }).fill('002');
  await screen.getByRole('textbox', { name: 'Song', exact: true }).fill('A new song');
  await screen.getByRole('button', { name: 'Create card' }).click();
  await expect
    .element(table.getByRole('columnheader', { name: 'Song', exact: true }))
    .toHaveAttribute('aria-sort', 'ascending');
  await expect.element(table.getByRole('row').nth(1)).toHaveTextContent('A new song');
  await expect.element(add).toHaveFocus();
});

test('reports whitespace-only manual identifiers and focuses the collection disclosure after creation', async () => {
  const screen = await render(App);
  await screen.getByRole('button', { name: 'Start without a file' }).click();
  const add = screen.getByText('Add collection', { exact: true });
  await add.click();
  await screen.getByRole('textbox', { name: 'Collection name' }).fill('My songs');
  const sku = screen.getByRole('textbox', { name: 'SKU' });
  await sku.fill('   ');
  await screen.getByRole('button', { name: 'Create collection' }).click();
  await expect.element(sku).toBeInvalid();
  await sku.fill('set\u2028one');
  await screen.getByRole('button', { name: 'Create collection' }).click();
  await expect.element(add).toHaveFocus();
  await screen.getByText('Add card', { exact: true }).click();
  const number = screen.getByRole('textbox', { name: 'Card number' });
  await number.fill(' ');
  await screen.getByRole('button', { name: 'Create card' }).click();
  await expect.element(number).toBeInvalid();
});

test('recovers from a read failure and keeps the newer catalog when an earlier read finishes late', async () => {
  const screen = await render(App);
  const input = screen.getByLabelText('Choose JSON file');
  const originalRead = File.prototype.text;
  let finishRead: (value: string) => void = () => {
    throw new Error('The previous file was never read');
  };
  const read = vi.spyOn(File.prototype, 'text').mockImplementation(function (this: File) {
    if (this.name === 'unreadable.json') return Promise.reject(new Error('Read failed'));
    if (this.name === 'slow.json')
      return new Promise<string>((resolve) => {
        finishRead = resolve;
      });
    return originalRead.call(this);
  });
  try {
    await input.upload(new File([''], 'unreadable.json'));
    await expect.element(screen.getByRole('alert')).toHaveTextContent('The file could not be read.');
    await input.upload(new File([''], 'slow.json'));
    await expect.element(screen.getByRole('status')).toHaveTextContent('Reading file');
    await input.upload(new File(['{"updated_on":0,"gamesets":[]}'], 'current.json'));
    await expect.element(screen.getByRole('status')).toHaveTextContent('Opened current.json');
    finishRead('{"updated_on":1,"gamesets":[]}');
    await Promise.resolve();
    await expect.element(screen.getByRole('status')).toHaveTextContent('Opened current.json');
  } finally {
    read.mockRestore();
  }
});
