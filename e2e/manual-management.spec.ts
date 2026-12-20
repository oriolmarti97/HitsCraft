import { expect, test } from '@playwright/test';

test('creates collections and cards from scratch and retains selections', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start without a file' }).click();
  await expect(
    page.getByRole('heading', { name: 'Select cards' }),
  ).toBeFocused();
  await page.getByText('Add collection', { exact: true }).click();
  await page.getByLabel('Collection name').fill('My songs');
  await page.getByLabel('SKU', { exact: true }).fill('my-set');
  await page.getByLabel('Language', { exact: true }).fill('English');
  await page.getByRole('button', { name: 'Create collection' }).click();
  const collection = page
    .locator('section.gameset')
    .filter({ has: page.getByRole('heading', { name: 'My songs' }) });
  await collection.getByText('Add card', { exact: true }).click();
  await collection
    .getByRole('textbox', { name: 'Card number', exact: true })
    .fill('001');
  await collection
    .getByRole('textbox', { name: 'Spotify ID', exact: true })
    .fill('track-one');
  await collection
    .getByRole('textbox', { name: 'Song', exact: true })
    .fill('First song');
  await collection
    .getByRole('textbox', { name: 'Artist', exact: true })
    .fill('Artist');
  await collection
    .getByRole('textbox', { name: 'Year', exact: true })
    .fill('2000');
  await collection.getByRole('button', { name: 'Create card' }).click();
  await collection
    .getByRole('checkbox', { name: 'Select First song, card 001' })
    .check();
  await collection.getByText('Add card', { exact: true }).click();
  await collection
    .getByRole('textbox', { name: 'Card number', exact: true })
    .fill('002');
  await collection
    .getByRole('textbox', { name: 'Song', exact: true })
    .fill('Second song');
  await collection.getByRole('button', { name: 'Create card' }).click();
  await expect(
    collection.getByRole('checkbox', { name: 'Select First song, card 001' }),
  ).toBeChecked();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  await expect(
    page.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('First song');
  await page
    .getByRole('textbox', { name: 'Song, card 001' })
    .fill('Reviewed song');
  await page.getByRole('button', { name: 'Back to selection' }).click();
  await expect(
    collection.getByRole('button', { name: 'Edit card 001' }),
  ).toHaveCount(0);
  await expect(
    collection.getByRole('button', { name: 'Remove card 001' }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  await expect(
    page.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Reviewed song');
  await page.getByRole('button', { name: 'Prepare export' }).click();
  await expect(
    page.getByRole('img', { name: 'QR face preview' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Back to review' }).click();
  await page.getByRole('button', { name: 'Back to selection' }).click();
  await expect(collection.getByLabel('Edit collection My songs')).toHaveCount(
    0,
  );
  await expect(
    collection.getByRole('button', { name: 'Remove collection My songs' }),
  ).toHaveCount(0);
  await collection
    .getByRole('checkbox', { name: 'Select Second song, card 002' })
    .check();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  await expect(
    page.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Reviewed song');
  await expect(
    page.getByRole('textbox', { name: 'Song, card 002' }),
  ).toHaveValue('Second song');
});

test('manages imported collections and preserves selected cards', async ({
  page,
}) => {
  await page.goto('/');
  const example = await page
    .getByRole('region', { name: 'JSON format' })
    .locator('pre code')
    .innerText();
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'import.json',
    mimeType: 'application/json',
    buffer: Buffer.from(example),
  });
  const collection = page
    .locator('section.gameset')
    .filter({ has: page.getByRole('heading', { name: 'Example Collection' }) });
  const original = collection.getByRole('checkbox', {
    name: 'Select Example Song, card 00001',
  });
  await original.check();
  await collection.getByText('Add card', { exact: true }).click();
  await collection
    .getByRole('textbox', { name: 'Card number', exact: true })
    .fill('002');
  await collection
    .getByRole('textbox', { name: 'Song', exact: true })
    .fill('Added song');
  await collection.getByRole('button', { name: 'Create card' }).click();
  await expect(original).toBeChecked();
  await collection
    .getByRole('checkbox', { name: 'Select Added song, card 002' })
    .check();
  await expect(
    collection.getByRole('button', {
      name: 'Remove collection Example Collection',
    }),
  ).toHaveCount(0);
  await expect(original).toBeChecked();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  await expect(
    page.getByRole('textbox', { name: 'Song, card 00001' }),
  ).toHaveValue('Example Song');
  await expect(
    page.getByRole('textbox', { name: 'Song, card 002' }),
  ).toHaveValue('Added song');
});
