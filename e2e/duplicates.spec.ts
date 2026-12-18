import { expect, test } from '@playwright/test';

test('reports duplicates only among included review rows and keeps user choices', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'duplicates.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: [
          {
            sku: 'set01',
            gameset_data: {
              gameset_name: 'Collection A',
              gameset_language: 'English',
              cards: [
                {
                  CardNumber: '001',
                  Spotify: 'sameID',
                  HitsCraftData: {
                    song: 'First title',
                    author: 'Artist A',
                    year: '2000',
                  },
                },
                {
                  CardNumber: '002',
                  Spotify: 'sameID',
                  HitsCraftData: {
                    song: 'Second title',
                    author: 'Artist B',
                    year: '2001',
                  },
                },
                {
                  CardNumber: '003',
                  Spotify: 'differentID',
                  HitsCraftData: {
                    song: 'First title',
                    author: 'Artist A',
                    year: '2000',
                  },
                },
                {
                  CardNumber: '004',
                  Spotify: 'sameID',
                  HitsCraftData: {
                    song: 'Unselected song',
                    author: 'Artist C',
                    year: '2002',
                  },
                },
              ],
            },
          },
        ],
      }),
    ),
  });

  for (const name of [
    'Select First title, card 001',
    'Select Second title, card 002',
    'Select First title, card 003',
  ]) {
    await page.getByRole('checkbox', { name, exact: true }).check();
  }
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  const review = page.getByRole('table', { name: 'Review cards' });
  const report = page.getByRole('region', { name: 'Duplicate report' });
  await expect(report).toHaveCount(0);
  await page.getByRole('button', { name: 'Detect duplicates' }).click();
  await expect(report.getByRole('status')).toHaveText(
    '1 duplicate Spotify ID found among included cards.',
  );
  await expect(report.getByRole('listitem')).toHaveText([
    'Row 1 · First title · Collection A (set01) · Card 001',
    'Row 2 · Second title · Collection A (set01) · Card 002',
  ]);
  await expect(review.getByRole('checkbox', { checked: true })).toHaveCount(3);

  await review
    .getByRole('textbox', { name: 'Song, card 002', exact: true })
    .fill('Edited title');
  await expect(report.getByRole('listitem').nth(1)).toContainText(
    'Edited title',
  );
  const second = review.getByRole('checkbox', {
    name: 'Include card 002',
    exact: true,
  });
  await second.uncheck();
  await expect(report.getByRole('status')).toHaveText(
    'No duplicate Spotify IDs found among included cards.',
  );
  await page.getByRole('button', { name: 'Detect duplicates' }).click();
  await expect(second).not.toBeChecked();
  await expect(report.getByRole('listitem')).toHaveCount(0);

  await second.check();
  await expect(report.getByRole('listitem')).toHaveCount(2);
  for (const checkbox of await review.getByRole('checkbox').all()) {
    await checkbox.uncheck();
  }
  await expect(report.getByRole('status')).toHaveText(
    'No duplicate Spotify IDs found among included cards.',
  );
});
