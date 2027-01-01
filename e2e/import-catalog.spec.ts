import { expect, test } from '@playwright/test';

test('imports a local catalog and selects cards across gamesets', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('HitsCraft');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(
    page.getByText('Create printable music cards for Hitster-style games.', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(page.getByText('Start by loading a JSON collection', { exact: false })).toBeVisible();
  const formatGuide = page.getByRole('region', { name: 'JSON format' });
  const selectionHeading = page.getByRole('heading', { name: 'Select cards' });
  await expect(formatGuide).toBeVisible();
  await expect(selectionHeading).toHaveCount(0);
  await page.context().setOffline(true);

  const input = page.getByLabel('Choose JSON file');
  await input.setInputFiles({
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
                {
                  HitsCraftData: {
                    song: 'New Religion',
                    author: 'Bebe Rexha, Faithless',
                    year: '2026',
                  },
                  CardNumber: '009',
                  Spotify: '2Lb9ww5vZAnveWnrFQfAKR',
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
                  CardNumber: '009',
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
  await expect(selectionHeading).toBeFocused();
  await expect(page.getByText('Choose the cards to include', { exact: false })).toBeVisible();
  await expect(formatGuide).toHaveCount(0);
  await expect(input).toHaveCount(0);

  const temazos = page.getByRole('table', {
    name: 'Hitster Original - Temazos',
  });
  await expect(temazos.getByRole('rowheader', { name: '00334' })).toBeVisible();
  for (const value of ['Jamaican (Bam Bam)', 'HUGEL, SOLTO (FR)', '2025', '7e4zDInS6tA2jwzphvs2Ay']) {
    await expect(temazos.getByRole('cell', { name: value, exact: true })).toBeVisible();
  }
  await expect(temazos.getByRole('columnheader')).toHaveText([
    'Select',
    'Card number',
    'Song',
    'Artist',
    'Year',
    'Spotify ID',
  ]);
  const track = temazos.getByRole('link', {
    name: '7e4zDInS6tA2jwzphvs2Ay',
    exact: true,
  });
  await expect(track).toHaveAttribute('href', 'https://open.spotify.com/track/7e4zDInS6tA2jwzphvs2Ay');
  await expect(track).toHaveAttribute('target', '_blank');

  const summer = page.getByRole('table', { name: 'Estiu' });
  await expect(summer.getByRole('cell', { name: 'Bona nit', exact: true })).toBeVisible();
  await expect(temazos.getByRole('cell', { name: 'Bona nit', exact: true })).toHaveCount(0);
  await expect(page.getByText('aaaa0008')).toBeVisible();
  await expect(page.getByText('Spain')).toBeVisible();
  await expect(page).toHaveTitle('HitsCraft');

  const selectAll = page.getByRole('checkbox', {
    name: 'Select all',
    exact: true,
  });
  const reviewButton = page.getByRole('button', {
    name: 'Review selected cards',
  });
  await expect(reviewButton).toBeDisabled();
  const selectTemazos = page.getByRole('checkbox', {
    name: 'Select collection Hitster Original - Temazos',
  });
  const jamaican = temazos.getByRole('checkbox', {
    name: 'Select Jamaican (Bam Bam), card 00334',
  });
  const newReligion = temazos.getByRole('checkbox', {
    name: 'Select New Religion, card 009',
  });
  const bonaNit = summer.getByRole('checkbox', {
    name: 'Select Bona nit, card 009',
  });

  await expect(selectAll).not.toBeChecked();
  await selectTemazos.check();
  await expect(jamaican).toBeChecked();
  await expect(newReligion).toBeChecked();
  await expect(bonaNit).not.toBeChecked();

  await bonaNit.check();
  await expect(selectAll).toBeChecked();
  await jamaican.uncheck();
  await expect(selectTemazos).toHaveJSProperty('indeterminate', true);
  await expect(selectAll).toHaveJSProperty('indeterminate', true);
  await expect(newReligion).toBeChecked();
  await expect(bonaNit).toBeChecked();

  await selectTemazos.check();
  await selectTemazos.uncheck();
  await expect(jamaican).not.toBeChecked();
  await expect(newReligion).not.toBeChecked();
  await expect(bonaNit).toBeChecked();

  await selectAll.check();
  await expect(jamaican).toBeChecked();
  await expect(newReligion).toBeChecked();
  await expect(bonaNit).toBeChecked();
  await selectAll.uncheck();
  await expect(jamaican).not.toBeChecked();
  await expect(newReligion).not.toBeChecked();
  await expect(bonaNit).not.toBeChecked();

  const rowNumbers = temazos.getByRole('rowheader');
  await expect(rowNumbers).toHaveText(['00334', '009']);
  await jamaican.check();

  for (const [name, ascending] of [
    ['Select', ['009', '00334']],
    ['Card number', ['009', '00334']],
    ['Song', ['00334', '009']],
    ['Artist', ['009', '00334']],
    ['Year', ['00334', '009']],
    ['Spotify ID', ['009', '00334']],
  ] as const) {
    const header = temazos.getByRole('columnheader', { name, exact: true });
    const button = header.getByRole('button');

    await button.click();
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await expect(rowNumbers).toHaveText(ascending);
    await button.click();
    await expect(header).toHaveAttribute('aria-sort', 'descending');
    await expect(rowNumbers).toHaveText([...ascending].reverse());
  }

  await expect(jamaican).toBeChecked();
  await expect(newReligion).not.toBeChecked();

  await page.setViewportSize({ width: 390, height: 844 });
  // Measure in one table evaluation. A union of role locators crashes Playwright Firefox here.
  const lineCounts = await temazos.evaluate((table) => {
    const headers = Array.from(table.querySelectorAll('thead button > span:first-child'));
    const cells = Array.from(table.querySelectorAll('td')).filter((cell) =>
      ['2025', '7e4zDInS6tA2jwzphvs2Ay'].includes(cell.textContent.trim()),
    );
    if (headers.length !== 6 || cells.length !== 2) throw new Error('Missing layout samples');
    return [...headers, ...cells].map((cell) => {
      const range = document.createRange();
      range.selectNodeContents(cell.querySelector('code') ?? cell);
      return range.getClientRects().length;
    });
  });
  expect(lineCounts).toEqual([1, 1, 1, 1, 1, 1, 1, 1]);

  await expect
    .poll(() =>
      page.evaluate(() => {
        const { scrollWidth, clientWidth } = document.documentElement;
        return scrollWidth <= clientWidth;
      }),
    )
    .toBe(true);

  await page.setViewportSize({ width: 1280, height: 900 });
  await bonaNit.check();
  await reviewButton.click();
  const review = page.getByRole('table', { name: 'Review cards' });
  await expect(review.getByRole('rowheader')).toHaveText(['00334', '009']);
  await expect(review.getByRole('checkbox', { checked: true })).toHaveCount(2);

  const song = review.getByRole('textbox', {
    name: 'Song, card 00334',
    exact: true,
  });
  const artist = review.getByRole('textbox', {
    name: 'Artist, card 00334',
    exact: true,
  });
  const year = review.getByRole('textbox', {
    name: 'Year, card 00334',
    exact: true,
  });
  await song.fill('Edited song');
  await artist.fill('Edited artist');
  await year.fill('2001');
  const summerIncluded = review.getByRole('checkbox', {
    name: 'Include card 009',
    exact: true,
  });
  await summerIncluded.uncheck();

  await page.getByRole('button', { name: 'Back to selection' }).click();
  await expect(jamaican).toBeChecked();
  await expect(bonaNit).toBeChecked();
  await newReligion.check();
  await reviewButton.click();
  await expect(review.getByRole('rowheader')).toHaveText(['00334', '009', '009']);
  await expect(song).toHaveValue('Edited song');
  await expect(artist).toHaveValue('Edited artist');
  await expect(year).toHaveValue('2001');
  await expect(review.getByRole('row').filter({ hasText: 'Estiu' }).getByRole('checkbox')).not.toBeChecked();
  await expect(review.getByRole('checkbox', { checked: true })).toHaveCount(2);

  await page.getByRole('button', { name: 'Back to selection' }).click();
  await jamaican.uncheck();
  await reviewButton.click();
  await expect(review.getByRole('rowheader')).toHaveText(['009', '009']);
  await expect(song).toHaveCount(0);
});
