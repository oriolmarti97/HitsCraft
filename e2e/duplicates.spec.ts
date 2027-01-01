import { expect, test } from '@playwright/test';

test('reports duplicates only among included review rows and keeps user choices', async ({ page }) => {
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
  await expect(report.getByRole('status')).toHaveText('3 duplicate groups found among included cards.');
  await report.getByRole('button', { name: 'Remove duplicates' }).click();
  for (const number of ['001', '005']) {
    await expect(review.getByRole('checkbox', { name: `Include card ${number}` })).toBeChecked();
  }
  for (const number of ['002', '003', '006']) {
    await expect(review.getByRole('checkbox', { name: `Include card ${number}` })).not.toBeChecked();
    await review.getByRole('checkbox', { name: `Include card ${number}` }).check();
  }
  await expect(report.getByRole('status')).toHaveText('3 duplicate groups found among included cards.');
  const pages = report.getByRole('navigation', { name: 'Duplicate pages' });
  await expect(report.getByText('Match by Spotify ID:')).toBeVisible();
  await expect(report.getByText('sameID', { exact: true })).toBeVisible();
  await expect(report.getByText('otherID', { exact: true })).toHaveCount(0);
  await pages.getByRole('button', { name: 'Next page' }).click();
  await expect(report.getByText('otherID', { exact: true })).toBeVisible();
  await pages.getByRole('button', { name: 'Previous page' }).click();

  await review.getByRole('textbox', { name: 'Song, card 002' }).fill('Edited title');
  const reportSecond = report.getByRole('checkbox', { name: /Edited title/ });
  const second = review.getByRole('checkbox', {
    name: 'Include card 002',
    exact: true,
  });
  await reportSecond.uncheck();
  await expect(second).not.toBeChecked();
  await expect(reportSecond).not.toBeChecked();
  await expect(report.getByRole('status')).toHaveText('2 duplicate groups found among included cards.');
  await second.check();
  await expect(reportSecond).toBeChecked();
  await reportSecond.uncheck();
  await page.getByRole('button', { name: 'Detect duplicates' }).click();
  await expect(report.getByText('otherID', { exact: true })).toBeVisible();
  await expect(report.getByText('sameID', { exact: true })).toHaveCount(0);
  await report.getByRole('button', { name: 'Remove duplicates' }).click();
  for (const number of ['001', '005']) {
    await expect(review.getByRole('checkbox', { name: `Include card ${number}` })).toBeChecked();
  }
  for (const number of ['002', '003', '006']) {
    await expect(review.getByRole('checkbox', { name: `Include card ${number}` })).not.toBeChecked();
  }
  await expect(report.getByRole('status')).toHaveText('No duplicates found among included cards.');
  await review.getByRole('checkbox', { name: 'Include card 003' }).check();
  await expect(report.getByRole('status')).toHaveText('1 duplicate group found among included cards.');
});

test('reviews song title matches and synchronizes inclusion', async ({ page }) => {
  await page.goto('/');
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'songs.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: [
          {
            sku: 'set',
            gameset_data: {
              gameset_name: 'Songs',
              gameset_language: 'English',
              cards: [
                {
                  CardNumber: '001',
                  Spotify: 'a',
                  HitsCraftData: {
                    song: 'Song',
                    author: 'Artist',
                    year: '2000',
                  },
                },
                {
                  CardNumber: '002',
                  Spotify: 'b',
                  HitsCraftData: {
                    song: ' song ',
                    author: 'artist',
                    year: '2000',
                  },
                },
                {
                  CardNumber: '003',
                  Spotify: 'c',
                  HitsCraftData: {
                    song: 'Other',
                    author: 'Artist',
                    year: '2000',
                  },
                },
                {
                  CardNumber: '004',
                  Spotify: 'd',
                  HitsCraftData: {
                    song: 'OTHER',
                    author: 'Different',
                    year: '2001',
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
  await page.getByRole('button', { name: 'Detect duplicates' }).click();
  const report = page.getByRole('region', { name: 'Duplicate report' });
  const review = page.getByRole('table', { name: 'Review cards' });
  await expect(report.getByRole('status')).toHaveText('2 duplicate groups found among included cards.');
  await expect(report.getByText('Match by song title:')).toBeVisible();
  await expect(report.getByText('Complete match (song, artist and year)')).toBeVisible();
  const artist = review.getByRole('textbox', { name: 'Artist, card 002' });
  await artist.fill('Changed artist');
  await expect(report.getByText('Partial match (song title only)')).toBeVisible();
  await expect(report.getByText(/Changed artist.*2000/)).toBeVisible();
  await artist.fill('artist');
  await expect(report.getByText('Complete match (song, artist and year)')).toBeVisible();
  await report.getByRole('checkbox', { name: /Card 002/ }).uncheck();
  await expect(review.getByRole('checkbox', { name: 'Include card 002' })).not.toBeChecked();
  await report.getByRole('button', { name: 'Next page' }).click();
  await expect(report.getByText('Partial match (song title only)')).toBeVisible();
  await expect(report.getByText(/Different.*2001/)).toBeVisible();
});
