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
  await expect(
    page.getByRole('table', { name: 'All cards', exact: true }),
  ).not.toBeVisible();
  await page.getByText('Field lengths', { exact: true }).click();
  const allLengths = page.getByRole('table', {
    name: 'All cards',
    exact: true,
  });
  const includedLengths = page.getByRole('table', {
    name: 'Included cards',
    exact: true,
  });
  await expect(allLengths.getByRole('row', { name: /^Song / })).toContainText(
    '23',
  );
  await expect(
    includedLengths.getByRole('row', { name: /^Year / }),
  ).toContainText('4');
  await review
    .getByRole('textbox', { name: 'Year, card 00001', exact: true })
    .fill('99');
  await expect(
    includedLengths.getByRole('row', { name: /^Year / }),
  ).toContainText('2');
  await review
    .getByRole('textbox', { name: 'Year, card 00001', exact: true })
    .fill('1999');
  const configure = page.getByRole('button', {
    name: 'Prepare export',
    exact: true,
  });
  await expect(
    page.getByRole('button', { name: 'Download card PDF', exact: true }),
  ).toHaveCount(0);
  await configure.click();
  await expect(
    page.getByText('Preview the card faces and download the PDF.', {
      exact: false,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Download card PDF' }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Information face preview' }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'QR face preview' }),
  ).toBeVisible();
  const printSettings = page
    .locator('details.settings-panel')
    .filter({ has: page.getByText('Print settings', { exact: true }) });
  const templateSettings = page.locator('details.settings-panel').filter({
    has: page.locator('summary').getByText('Card templates', { exact: true }),
  });
  await expect(printSettings).not.toHaveAttribute('open');
  await expect(templateSettings).not.toHaveAttribute('open');
  const downloadPosition = await page
    .getByRole('button', { name: 'Download card PDF' })
    .boundingBox();
  const settingsPosition = await printSettings.boundingBox();
  expect(downloadPosition?.y).toBeLessThan(settingsPosition?.y ?? 0);
  await page.getByText('Print settings', { exact: true }).click();
  await page.getByText('Card templates', { exact: true }).click();
  const localeInput = page.getByRole('combobox', { name: 'QR URL locale' });
  await expect(localeInput).toHaveValue('es');
  expect(
    await page
      .locator('#qr-locales option')
      .evaluateAll((options) =>
        options.map((option) => option.getAttribute('value')),
      ),
  ).toEqual(['br', 'ca', 'fr', 'de', 'hu', 'nl', 'nordics', 'pl', 'es']);
  const qrPreviewImage = page.getByRole('img', {
    name: 'QR face preview',
    exact: true,
  });
  const originalQr = await qrPreviewImage.getAttribute('src');
  const qrColor = page.getByLabel('QR color', { exact: true });
  await expect(qrColor).toHaveValue('#000000');
  await qrColor.fill('#123456');
  await expect(qrPreviewImage).not.toHaveAttribute('src', originalQr ?? '');
  const coloredQr = decodeURIComponent(
    (await qrPreviewImage.getAttribute('src')) ?? '',
  );
  expect(coloredQr).toContain('fill="#123456"');
  expect(coloredQr).toContain('fill="#edcba9"');
  await localeInput.fill('fr');
  await expect(qrPreviewImage).not.toHaveAttribute('src', originalQr ?? '');
  await localeInput.fill('custom-locale');
  await expect(qrPreviewImage).toBeVisible();
  await localeInput.fill('');
  await expect(localeInput).toHaveAccessibleDescription(
    /Enter a valid QR URL locale/,
  );
  await expect(
    page.getByText('Enter a valid QR URL locale.', { exact: false }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Download card PDF' }),
  ).toBeDisabled();
  await localeInput.fill('fr');
  await expect(review).toHaveCount(0);
  const advanced = page.getByText('Advanced', { exact: true });
  await expect(
    page.getByText('Vary a circle’s radius by card number:'),
  ).not.toBeVisible();
  await advanced.click();
  await expect(page.getByRole('heading', { name: 'Long names' })).toBeVisible();
  await expect(
    page.getByText('class="card-text"', { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Calculations' }),
  ).toBeVisible();
  await expect(
    page.getByText('Vary a circle’s radius by card number:'),
  ).toBeVisible();
  await expect(
    page.getByText('<text>{{= year - 1900 }}</text>', { exact: true }),
  ).toBeVisible();
  await advanced.click();
  await expect(
    page
      .getByRole('region', { name: 'Available placeholders' })
      .getByRole('rowheader'),
  ).toHaveText([
    '{{song}}',
    '{{author}}',
    '{{year}}',
    '{{gameName}}',
    '{{collectionName}}',
    '{{collectionSku}}',
    '{{cardNumber}}',
    '{{spotifyId}}',
    '{{qr}}',
  ]);
  const gameName = page.getByRole('textbox', {
    name: 'Game name',
    exact: true,
  });
  await expect(gameName).toHaveValue('');
  await gameName.fill('My game');
  const cardSize = page.getByRole('spinbutton', {
    name: 'Card size (mm)',
    exact: true,
  });
  const duplexMode = page.getByRole('combobox', {
    name: 'Double-sided printing',
    exact: true,
  });
  await expect(cardSize).toHaveValue('60');
  const cardGap = page.getByRole('spinbutton', {
    name: 'Space between cards (mm)',
    exact: true,
  });
  await expect(cardGap).toHaveValue('0');
  await cardSize.fill('0');
  await expect(cardSize).toHaveAccessibleDescription(
    /Enter a finite card size/,
  );
  await expect(cardGap).toHaveAccessibleDescription(/Enter a finite card size/);
  await cardSize.fill('60');
  await cardGap.fill('5');
  await cardSize.fill('70');
  await duplexMode.selectOption('short-edge');
  const informationCode = page.getByRole('textbox', {
    name: 'Information face SVG',
    exact: true,
  });
  const qrCode = page.getByRole('textbox', {
    name: 'QR face SVG',
    exact: true,
  });
  const customInformation = (await informationCode.inputValue())
    .replace(
      'stop-color="hsl({{= (year * 17 + cardNumber % 31) % 360}}, 44%, 18%)"',
      'stop-color="#143b61"',
    )
    .replace(
      '</svg>',
      '<text x="5" y="58" font-size="1.5" fill="white">{{collectionName}}</text></svg>',
    );
  const customQr = (await qrCode.inputValue()).replace(
    'x="14" y="14" width="32" height="32"',
    'x="10" y="10" width="40" height="40"',
  );
  await informationCode.fill('<svg>');
  await expect(page.getByRole('alert')).toContainText('Enter valid SVG');
  await expect(
    page.getByRole('button', { name: 'Download card PDF', exact: true }),
  ).toBeDisabled();
  await informationCode.fill(customInformation);
  await qrCode.fill(customQr);
  await expect(
    page.getByRole('img', { name: 'Information face preview' }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'QR face preview' }),
  ).toBeVisible();
  const informationPreview = page.getByRole('img', {
    name: 'Information face preview',
  });
  const previewText = () =>
    informationPreview.evaluate((image) => {
      const url = image.getAttribute('src') ?? '';
      const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1));
      return new DOMParser().parseFromString(svg, 'image/svg+xml')
        .documentElement.textContent;
    });
  await expect.poll(previewText).toContain('My game');
  await expect.poll(previewText).toContain('Print collection');
  await gameName.fill('');
  await expect.poll(previewText).not.toContain('My game');
  await expect.poll(previewText).toContain('Print collection');
  await gameName.fill('My game');
  await page
    .getByRole('button', { name: 'Back to review', exact: true })
    .click();
  await expect(
    review.getByRole('textbox', { name: 'Song, card 00001', exact: true }),
  ).toHaveValue('Edited song · Cançó 日本語');
  await expect(
    review.getByRole('checkbox', { name: 'Include card 00014', exact: true }),
  ).not.toBeChecked();
  await configure.click();
  await expect(
    page.getByRole('button', { name: 'Download card PDF' }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Information face preview' }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'QR face preview' }),
  ).toBeVisible();
  await page.getByText('Print settings', { exact: true }).click();
  await page.getByText('Card templates', { exact: true }).click();
  await expect(gameName).toHaveValue('My game');
  await expect(localeInput).toHaveValue('fr');
  await expect(cardSize).toHaveValue('70');
  await expect(cardGap).toHaveValue('5');
  await expect(duplexMode).toHaveValue('short-edge');
  await expect(informationCode).toHaveValue(customInformation);
  await expect(qrCode).toHaveValue(customQr);
  await page.context().setOffline(true);
  const pendingDownload = page.waitForEvent('download');
  await page
    .getByRole('button', { name: 'Download card PDF', exact: true })
    .click();
  const download = await pendingDownload;
  const path = testInfo.outputPath('hitscraft-cards.pdf');
  await download.saveAs(path);
  const pdf = await PDFDocument.load(await readFile(path));
  expect(pdf.getPageCount()).toBe(6);
  for (const sheet of pdf.getPages()) {
    expect(sheet.getWidth()).toBeCloseTo((210 * 72) / 25.4);
    expect(sheet.getHeight()).toBeCloseTo((297 * 72) / 25.4);
  }
  const preferences = pdf.catalog.getOrCreateViewerPreferences();
  expect(preferences.getDuplex()).toBe(Duplex.DuplexFlipShortEdge);
  expect(preferences.getPrintScaling()).toBe(PrintScaling.None);
  await expect(page.getByText('PDF ready.', { exact: true })).toBeVisible();

  const repeatDownload = page.getByRole('link', {
    name: 'Download PDF again',
    exact: true,
  });
  await expect(repeatDownload).toBeVisible();
  const currentPdf = (await repeatDownload.getAttribute('href')) ?? '';
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(repeatDownload).toHaveAttribute('href', currentPdf);
  await expect(page.getByText('PDF ready.', { exact: true })).toBeVisible();
  await cardSize.fill('0');
  await expect(repeatDownload).toHaveCount(0);
  await expect(page.getByText('PDF ready.', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('alert')).toContainText('greater than 0');
  const downloadButton = page.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  await expect(downloadButton).toBeDisabled();
  await cardSize.fill('');
  await expect(downloadButton).toBeDisabled();
  await cardSize.fill('191');
  await expect(downloadButton).toBeDisabled();
  await cardSize.fill('60');
  await cardGap.fill('-1');
  await expect(downloadButton).toBeDisabled();
  await cardGap.fill('');
  await expect(downloadButton).toBeDisabled();
  await cardGap.fill('0');
  await duplexMode.selectOption('long-edge');
  const longEdgeDownload = page.waitForEvent('download');
  await downloadButton.click();
  const longEdgeFile = await longEdgeDownload;
  await expect(repeatDownload).toBeVisible();
  await expect(page.getByText('PDF ready.', { exact: true })).toBeVisible();
  const longEdgePath = testInfo.outputPath('long-edge-cards.pdf');
  await longEdgeFile.saveAs(longEdgePath);
  const longEdgePdf = await PDFDocument.load(await readFile(longEdgePath));
  expect(longEdgePdf.getPageCount()).toBe(4);
  expect(longEdgePdf.catalog.getOrCreateViewerPreferences().getDuplex()).toBe(
    Duplex.DuplexFlipLongEdge,
  );

  // Returning to review permits changing the set of cards for the next export.
  await page
    .getByRole('button', { name: 'Back to review', exact: true })
    .click();
  for (const checkbox of await review.getByRole('checkbox').all())
    await checkbox.uncheck();
  await expect(configure).toBeDisabled();
});

test('cancels the actual PDF generator after a settings change and allows regeneration', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      const count =
        Number(document.documentElement.dataset.pdfRenderCount ?? '0') + 1;
      document.documentElement.dataset.pdfRenderCount = String(count);
      if (count === 1) {
        await new Promise<void>((resolve) => {
          window.addEventListener('release-pdf-face', () => resolve(), {
            once: true,
          });
        });
      }
      await decode.call(this);
    };
  });
  await page.goto('/');
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'cancel.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: [
          {
            sku: 'set',
            gameset_data: {
              gameset_name: 'Collection',
              gameset_language: 'English',
              cards: Array.from({ length: 6 }, (_, index) => ({
                CardNumber: String(index + 1),
                Spotify: '',
                HitsCraftData: {
                  song: `Song ${index + 1}`,
                  author: 'Artist',
                  year: '2000',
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
  await page.getByRole('button', { name: 'Prepare export' }).click();
  await page.getByText('Print settings', { exact: true }).click();
  let downloads = 0;
  page.on('download', () => {
    downloads += 1;
  });
  const button = page.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  const renderCount = () =>
    page.evaluate(() =>
      Number(document.documentElement.dataset.pdfRenderCount ?? '0'),
    );
  await button.click();
  await expect.poll(renderCount).toBe(1);
  await page
    .getByRole('textbox', { name: 'Game name', exact: true })
    .fill('Updated game');
  await page.evaluate(() =>
    window.dispatchEvent(new Event('release-pdf-face')),
  );
  await expect(page.getByRole('alert')).toHaveText(
    'PDF generation cancelled because cards or export settings changed. Generate a new PDF.',
  );
  await expect(button).toBeEnabled();
  await expect(
    page.getByRole('link', { name: 'Download PDF again', exact: true }),
  ).toHaveCount(0);
  expect(await renderCount()).toBe(1);
  expect(downloads).toBe(0);

  const download = page.waitForEvent('download');
  await button.click();
  await download;
  await expect(page.getByText('PDF ready.', { exact: true })).toBeVisible();
  expect(await renderCount()).toBe(13);
  expect(downloads).toBe(1);
});
