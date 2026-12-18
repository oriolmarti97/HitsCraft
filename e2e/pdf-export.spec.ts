import { readFile } from 'node:fs/promises';
import { PDFDocument, Duplex, PrintScaling } from 'pdf-lib';
import { expect, test } from '@playwright/test';

test('exports edited included cards offline in paired A4 sheets', async ({
  page,
}, testInfo) => {
  await page.goto('/');
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'print.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: [
          {
            sku: 'aaaa0008',
            gameset_data: {
              gameset_name: 'Print collection',
              gameset_language: 'English',
              cards: Array.from({ length: 14 }, (_, index) => ({
                CardNumber: String(index + 1).padStart(5, '0'),
                Spotify: `spotify-${index + 1}`,
                HitsCraftData: {
                  song: `Song ${index + 1}`,
                  author: 'Artist',
                  year: '2025',
                },
              })),
            },
          },
        ],
      }),
    ),
  });
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  const review = page.getByRole('table', { name: 'Review cards' });
  await review
    .getByRole('textbox', { name: 'Song, card 00001', exact: true })
    .fill('Edited song · Cançó 日本語');
  await review
    .getByRole('textbox', { name: 'Artist, card 00001', exact: true })
    .fill('Edited artist');
  await review
    .getByRole('textbox', { name: 'Year, card 00001', exact: true })
    .fill('1999');
  await review
    .getByRole('checkbox', { name: 'Include card 00014', exact: true })
    .uncheck();
  await page.context().setOffline(true);
  const pendingDownload = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Download card PDF', exact: true })
    .click();
  const download = await pendingDownload;
  const path = testInfo.outputPath('hitscraft-cards.pdf');
  await download.saveAs(path);
  const pdf = await PDFDocument.load(await readFile(path));
  expect(pdf.getPageCount()).toBe(4);
  for (const sheet of pdf.getPages()) {
    expect(sheet.getWidth()).toBeCloseTo((210 * 72) / 25.4);
    expect(sheet.getHeight()).toBeCloseTo((297 * 72) / 25.4);
  }
  const preferences = pdf.catalog.getOrCreateViewerPreferences();
  expect(preferences.getDuplex()).toBe(Duplex.DuplexFlipLongEdge);
  expect(preferences.getPrintScaling()).toBe(PrintScaling.None);
  await expect(page.getByText('PDF ready.', { exact: true })).toBeVisible();

  // All unchecked rows should disable export, including after a completed download.
  for (const checkbox of await review.getByRole('checkbox').all())
    await checkbox.uncheck();
  await expect(
    page.getByRole('button', { name: 'Download card PDF', exact: true }),
  ).toBeDisabled();
});
