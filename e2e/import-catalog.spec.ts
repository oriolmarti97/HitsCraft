import { expect, test } from '@playwright/test';

test('opens a local file and displays all card fields in their gameset', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveTitle('HitsCraft');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.context().setOffline(true);

  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'collections.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 1795161861,
        gamesets: [
          {
            sku: 'aaaa0008',
            gameset_data: {
              gameset_language: 'Spain',
              gameset_name: 'Hitster Original - Temazos',
              cards: [
                {
                  HitsCraftData: {
                    song: 'Jamaican (Bam Bam)',
                    author: 'HUGEL, SOLTO (FR)',
                    year: '2025',
                  },
                  CardNumber: '00334',
                  Spotify: '7e4zDInS6tA2jwzphvs2Ay',
                },
              ],
            },
          },
          {
            sku: 'summer01',
            gameset_data: {
              gameset_language: 'Català',
              gameset_name: 'Estiu',
              cards: [
                {
                  CardNumber: '00225',
                  Spotify: '1Ev18ptTlc3CBQMmKsIfjY',
                  HitsCraftData: {
                    song: 'Bona nit',
                    author: 'Els Pets',
                    year: '1997',
                  },
                },
              ],
            },
          },
        ],
      }),
    ),
  });

  await expect(page.getByRole('status')).toContainText('collections.json');

  const temazos = page.getByRole('table', {
    name: 'Hitster Original - Temazos',
  });
  await expect(temazos.getByRole('rowheader', { name: '00334' })).toBeVisible();
  for (const value of [
    'Jamaican (Bam Bam)',
    'HUGEL, SOLTO (FR)',
    '2025',
    '7e4zDInS6tA2jwzphvs2Ay',
  ]) {
    await expect(
      temazos.getByRole('cell', { name: value, exact: true }),
    ).toBeVisible();
  }
  await expect(temazos.getByRole('columnheader')).toHaveText([
    'Card number',
    'Song',
    'Artist',
    'Year',
    'Spotify ID',
  ]);

  const summer = page.getByRole('table', { name: 'Estiu' });
  await expect(summer.getByRole('cell', { name: 'Bona nit' })).toBeVisible();
  await expect(temazos.getByRole('cell', { name: 'Bona nit' })).toHaveCount(0);
  await expect(page.getByText('aaaa0008')).toBeVisible();
  await expect(page.getByText('Spain')).toBeVisible();
  await expect(page).toHaveTitle('HitsCraft');

  await page.setViewportSize({ width: 390, height: 844 });
  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth <= clientWidth;
      }),
    )
    .toBe(true);
});
