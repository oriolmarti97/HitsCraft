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
                  CardNumber: '005',
                  Spotify: 'otherID',
                  HitsCraftData: {
                    song: 'Third title',
                    author: 'Artist D',
                    year: '2003',
                  },
                },
                {
                  CardNumber: '006',
                  Spotify: 'otherID',
                  HitsCraftData: {
                    song: 'Fourth title',
                    author: 'Artist E',
                    year: '2004',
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
    'Select Third title, card 005',
    'Select Fourth title, card 006',
  ]) {
    await page.getByRole('checkbox', { name, exact: true }).check();
  }
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  const review = page.getByRole('table', { name: 'Review cards' });
  const report = page.getByRole('region', { name: 'Duplicate report' });
  await expect(report).toHaveCount(0);
  await page.getByRole('button', { name: 'Detect duplicates' }).click();
  await expect(report.getByRole('status')).toHaveText(
    '2 duplicate Spotify IDs found among included cards.',
  );
  const pages = report.getByRole('navigation', { name: 'Duplicate pages' });
  await expect(report.getByText('sameID', { exact: true })).toBeVisible();
  await expect(report.getByText('otherID', { exact: true })).toHaveCount(0);
  await pages.getByRole('button', { name: 'Next page' }).click();
  await expect(report.getByText('otherID', { exact: true })).toBeVisible();
  await pages.getByRole('button', { name: 'Previous page' }).click();

  await review
    .getByRole('textbox', { name: 'Song, card 002' })
    .fill('Edited title');
  const reportSecond = report.getByRole('checkbox', { name: /Edited title/ });
  const second = review.getByRole('checkbox', {
    name: 'Include card 002',
    exact: true,
  });
  await reportSecond.uncheck();
  await expect(second).not.toBeChecked();
  await expect(reportSecond).not.toBeChecked();
  await expect(report.getByRole('status')).toHaveText(
    '1 duplicate Spotify ID found among included cards.',
  );
  await second.check();
  await expect(reportSecond).toBeChecked();
  await reportSecond.uncheck();
  await page.getByRole('button', { name: 'Detect duplicates' }).click();
  await expect(report.getByText('otherID', { exact: true })).toBeVisible();
  await expect(report.getByText('sameID', { exact: true })).toHaveCount(0);
});
