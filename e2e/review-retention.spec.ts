import { expect, test } from '@playwright/test';

test('retains deselected card edits and inclusion without mixing collections', async ({
  page,
}) => {
  const file = {
    name: 'review.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: ['A', 'B'].map((name) => ({
          sku: `set-${name}`,
          gameset_data: {
            gameset_name: `Collection ${name}`,
            gameset_language: 'English',
            cards: [
              {
                CardNumber: '001',
                Spotify: `track-${name}`,
                HitsCraftData: {
                  song: `Song ${name}`,
                  author: `Artist ${name}`,
                  year: '2000',
                },
              },
            ],
          },
        })),
      }),
    ),
  };
  await page.goto('/');
  const input = page.getByLabel('Choose JSON file');
  await input.setInputFiles(file);
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  const review = page.getByRole('button', { name: 'Review selected cards' });
  const table = page.getByRole('table', { name: 'Review cards' });
  const rowA = table.getByRole('row').filter({ hasText: 'Collection A' });
  const rowB = table.getByRole('row').filter({ hasText: 'Collection B' });
  await review.click();
  await expect(table.getByRole('columnheader')).toHaveText([
    'Include',
    'Collection',
    'Card number',
    'Song',
    'Artist',
    'Year',
    'Spotify ID',
  ]);
  await expect(
    rowA.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveAccessibleDescription('Collection A set-A');
  await expect(rowB.getByRole('checkbox')).toHaveAccessibleDescription(
    'Collection B set-B',
  );
  await rowA
    .getByRole('textbox', { name: 'Song, card 001' })
    .fill('Edited song A');
  await rowA
    .getByRole('textbox', { name: 'Artist, card 001' })
    .fill('Edited artist A');
  await rowA.getByRole('textbox', { name: 'Year, card 001' }).fill('1999');
  await rowA.getByRole('checkbox').uncheck();
  await rowB
    .getByRole('textbox', { name: 'Song, card 001' })
    .fill('Edited song B');
  await page.getByRole('button', { name: 'Back to selection' }).click();
  const selectA = page.getByRole('checkbox', {
    name: 'Select Song A, card 001',
    exact: true,
  });
  await selectA.uncheck();
  await review.click();
  await expect(rowA).toHaveCount(0);
  await expect(
    rowB.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Edited song B');
  await page.getByRole('button', { name: 'Back to selection' }).click();
  await selectA.check();
  await review.click();
  await expect(
    rowA.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Edited song A');
  await expect(
    rowA.getByRole('textbox', { name: 'Artist, card 001' }),
  ).toHaveValue('Edited artist A');
  await expect(
    rowA.getByRole('textbox', { name: 'Year, card 001' }),
  ).toHaveValue('1999');
  await expect(rowA.getByRole('checkbox')).not.toBeChecked();
  await table.getByRole('button', { name: 'Song', exact: true }).click();
  await table.getByRole('button', { name: 'Song', exact: true }).click();
  await expect(
    rowA.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveAccessibleDescription('Collection A set-A');
  await expect(rowB.getByRole('checkbox')).toHaveAccessibleDescription(
    'Collection B set-B',
  );
  await expect(
    rowA.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Edited song A');
  await expect(rowA.getByRole('checkbox')).not.toBeChecked();
  await expect(
    rowB.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Edited song B');

  await page.getByRole('button', { name: 'Back to selection' }).click();
  await page.getByRole('button', { name: 'Change file' }).click();
  await input.setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{'),
  });
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByRole('button', { name: 'Back to selection' }).click();
  await review.click();
  await expect(
    rowB.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Edited song B');
  await expect(rowA.getByRole('checkbox')).not.toBeChecked();
  await page.getByRole('button', { name: 'Back to selection' }).click();
  await page.getByRole('button', { name: 'Change file' }).click();
  await input.setInputFiles(file);
  await expect(
    page.getByRole('checkbox', { name: 'Select all', exact: true }),
  ).not.toBeChecked();
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await review.click();
  await expect(
    rowB.getByRole('textbox', { name: 'Song, card 001' }),
  ).toHaveValue('Song B');
  await expect(rowA.getByRole('checkbox')).toBeChecked();
});
