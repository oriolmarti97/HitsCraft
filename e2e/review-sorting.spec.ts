import { expect, test } from '@playwright/test';

test('sorts every review column and keeps edits and inclusion on the correct rows', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'review.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: [
          {
            sku: 'setB',
            gameset_data: {
              gameset_name: 'Collection B',
              gameset_language: 'English',
              cards: [
                {
                  CardNumber: '010',
                  Spotify: 'trackB',
                  HitsCraftData: {
                    song: 'Zebra',
                    author: 'Artist A',
                    year: '2000',
                  },
                },
              ],
            },
          },
          {
            sku: 'setA',
            gameset_data: {
              gameset_name: 'Collection A',
              gameset_language: 'English',
              cards: [
                {
                  CardNumber: '002',
                  Spotify: 'trackA',
                  HitsCraftData: {
                    song: 'Alpha',
                    author: 'Artist Z',
                    year: '1990',
                  },
                },
              ],
            },
          },
        ],
      }),
    ),
  });
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  await expect(
    page.getByText('Check the selected cards and edit their song', {
      exact: false,
    }),
  ).toBeVisible();
  const table = page.getByRole('table', { name: 'Review cards' });
  const rowNumbers = table.getByRole('rowheader');
  const secondIncluded = table.getByRole('checkbox', {
    name: 'Include card 002',
    exact: true,
  });
  await secondIncluded.uncheck();

  for (const [name, ascending] of [
    ['Include', ['002', '010']],
    ['Collection', ['002', '010']],
    ['Card number', ['002', '010']],
    ['Song', ['002', '010']],
    ['Artist', ['010', '002']],
    ['Year', ['002', '010']],
    ['Spotify ID', ['002', '010']],
  ] as const) {
    const header = table.getByRole('columnheader', { name, exact: true });
    const button = header.getByRole('button');
    await button.click();
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await expect(rowNumbers).toHaveText(ascending);
    await button.click();
    await expect(header).toHaveAttribute('aria-sort', 'descending');
    await expect(rowNumbers).toHaveText([...ascending].reverse());
  }

  const song = table.getByRole('textbox', {
    name: 'Song, card 002',
    exact: true,
  });
  await song.fill('Zulu');
  await table.getByRole('button', { name: 'Song', exact: true }).click();
  await expect(rowNumbers).toHaveText(['010', '002']);
  await expect(song).toHaveValue('Zulu');
  await expect(secondIncluded).not.toBeChecked();
  await table.getByRole('button', { name: 'Include', exact: true }).click();
  await expect(rowNumbers).toHaveText(['002', '010']);
  await secondIncluded.check();
  await expect(song).toHaveValue('Zulu');
  await expect(table.getByRole('checkbox', { checked: true })).toHaveCount(2);
});
