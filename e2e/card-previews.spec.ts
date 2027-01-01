import { expect, test, type Page } from '@playwright/test';

async function openExport(page: Page, secondSku = 'set-b', secondNumber = '00001', extraCards = 0) {
  await page.goto('/');
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'previews.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: [
          {
            sku: 'set-a',
            gameset_data: {
              gameset_name: 'Collection A',
              gameset_language: 'English',
              cards: [
                {
                  CardNumber: '00001',
                  Spotify: '',
                  HitsCraftData: {
                    song: 'Alpha',
                    author: 'Artist A',
                    year: '2025',
                  },
                },
              ],
            },
          },
          {
            sku: secondSku,
            gameset_data: {
              gameset_name: 'Collection B',
              gameset_language: 'English',
              cards: [
                {
                  CardNumber: secondNumber,
                  Spotify: '',
                  HitsCraftData: {
                    song: 'Beta',
                    author: 'Artist B',
                    year: '0',
                  },
                },
                {
                  CardNumber: '00002',
                  Spotify: '',
                  HitsCraftData: {
                    song: 'Gamma',
                    author: 'Artist C',
                    year: '1999',
                  },
                },
                ...Array.from({ length: extraCards }, (_, index) => ({
                  CardNumber: String(index + 3).padStart(5, '0'),
                  Spotify: '',
                  HitsCraftData: {
                    song: `Extra song ${index + 1}`,
                    author: 'Artist',
                    year: '2000',
                  },
                })),
              ],
            },
          },
        ],
      }),
    ),
  });
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  await page.getByRole('button', { name: 'Prepare export' }).click();
}

async function informationSource(page: Page) {
  const source =
    (await page.getByRole('img', { name: 'Information face preview', exact: true }).getAttribute('src')) ?? '';
  return decodeURIComponent(source.slice(source.indexOf(',') + 1));
}

test('browses both faces in export order and resets safely when included cards change', async ({ page }, testInfo) => {
  await openExport(page);
  await page.getByRole('button', { name: 'Back to review', exact: true }).click();
  const review = page.getByRole('table', { name: 'Review cards', exact: true });
  await review.getByRole('button', { name: 'Year', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare export' }).click();
  const preview = page.getByRole('region', {
    name: 'Card preview',
    exact: true,
  });
  const previous = preview.getByRole('button', {
    name: 'Previous page',
    exact: true,
  });
  const next = preview.getByRole('button', { name: 'Next page', exact: true });
  const first = preview.getByRole('button', {
    name: 'First page',
    exact: true,
  });
  const last = preview.getByRole('button', { name: 'Last page', exact: true });
  const pageNumber = preview.getByRole('spinbutton', {
    name: 'Page',
    exact: true,
  });
  await expect(first).toBeDisabled();
  await expect(previous).toBeDisabled();
  await expect(preview.getByRole('img')).toHaveCount(2);
  await expect(preview.getByRole('status')).toHaveText('Page 1 of 3: Collection B (set-b) · Card 00001');
  expect(await informationSource(page)).toContain('Beta');
  const firstQr = await page.getByRole('img', { name: 'QR face preview', exact: true }).getAttribute('src');
  await next.click();
  await expect(preview.getByRole('status')).toHaveText('Page 2 of 3: Collection B (set-b) · Card 00002');
  expect(await informationSource(page)).toContain('Gamma');
  await expect(page.getByRole('img', { name: 'QR face preview', exact: true })).not.toHaveAttribute(
    'src',
    firstQr ?? '',
  );
  await last.click();
  await expect(last).toBeDisabled();
  await expect(next).toBeDisabled();
  await expect(preview.getByRole('status')).toHaveText('Page 3 of 3: Collection A (set-a) · Card 00001');
  expect(await informationSource(page)).toContain('Alpha');
  await expect(page.getByRole('img', { name: 'QR face preview', exact: true })).not.toHaveAttribute(
    'src',
    firstQr ?? '',
  );
  await first.click();
  await expect(pageNumber).toHaveValue('1');
  expect(await informationSource(page)).toContain('Beta');
  await pageNumber.fill('2');
  await pageNumber.press('Enter');
  await expect(preview.getByRole('status')).toHaveText('Page 2 of 3: Collection B (set-b) · Card 00002');
  expect(await informationSource(page)).toContain('Gamma');
  await expect(preview.getByRole('img')).toHaveCount(2);
  await pageNumber.fill('4');
  await preview.getByRole('button', { name: 'Go', exact: true }).click();
  await expect.poll(() => pageNumber.evaluate((input) => input.matches(':invalid'))).toBe(true);
  await expect(preview.getByRole('status')).toHaveText('Page 2 of 3: Collection B (set-b) · Card 00002');
  await pageNumber.fill('3');
  await preview.getByRole('button', { name: 'Go', exact: true }).click();
  await expect(preview.getByRole('status')).toHaveText('Page 3 of 3: Collection A (set-a) · Card 00001');
  await preview.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('preview-desktop.png') });
  await page.getByText('Print settings', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Game name', exact: true }).fill('Updated game');
  expect(await informationSource(page)).toContain('Updated game');
  await page.getByText('Card templates', { exact: true }).click();
  const informationCode = page.getByRole('textbox', {
    name: 'Information face SVG',
    exact: true,
  });
  await informationCode.fill(
    (await informationCode.inputValue()).replace('</svg>', '<text>Custom template</text></svg>'),
  );
  expect(await informationSource(page)).toContain('Custom template');
  expect(await informationSource(page)).toContain('Alpha');
  await expect(
    page.getByRole('img', {
      name: 'Information face editor preview',
      exact: true,
    }),
  ).toHaveAttribute(
    'src',
    (await page.getByRole('img', { name: 'Information face preview', exact: true }).getAttribute('src')) ?? '',
  );
  await page.setViewportSize({ width: 390, height: 900 });
  await previous.click();
  await expect(preview.getByRole('status')).toHaveText('Page 2 of 3: Collection B (set-b) · Card 00002');
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth))
    .toBe(true);
  await preview.scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('preview-mobile.png') });
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.getByRole('button', { name: 'Back to review', exact: true }).click();
  await review.getByRole('row').filter({ hasText: 'Collection A' }).getByRole('checkbox').uncheck();
  await review
    .getByRole('row')
    .filter({ hasText: 'Collection B' })
    .filter({
      has: page.getByRole('textbox', { name: 'Song, card 00001', exact: true }),
    })
    .getByRole('checkbox')
    .uncheck();
  await page.getByRole('button', { name: 'Prepare export' }).click();
  await expect(preview.getByRole('status')).toHaveText('Page 1 of 1: Collection B (set-b) · Card 00002');
  await expect(first).toBeDisabled();
  await expect(previous).toBeDisabled();
  await expect(next).toBeDisabled();
  await expect(last).toBeDisabled();
  await expect(pageNumber).toHaveValue('1');
  await expect(preview.getByRole('img')).toHaveCount(2);
  expect(await informationSource(page)).toContain('Gamma');
});

test('changing the game name does not reparse every card', async ({ page }) => {
  await page.addInitScript(() => {
    let parses = 0;
    const parse = DOMParser.prototype.parseFromString;
    DOMParser.prototype.parseFromString = function (source, type) {
      parses += 1;
      return parse.call(this, source, type);
    };
    Object.defineProperty(window, '__svgParseCount', { get: () => parses });
  });
  await openExport(page, 'set-b', '00001', 50);
  const download = page.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  await expect(download).toBeEnabled();
  await page.getByText('Print settings', { exact: true }).click();
  const name = page.getByRole('textbox', { name: 'Game name', exact: true });
  const qrPreview = page.getByRole('img', {
    name: 'QR face preview',
    exact: true,
  });
  const qrSource = async () => {
    const source = (await qrPreview.getAttribute('src')) ?? '';
    return decodeURIComponent(source.slice(source.indexOf(',') + 1));
  };
  const qrCode = (source: string) =>
    source.match(
      /<svg (?:xmlns="http:\/\/www\.w3\.org\/2000\/svg" )?viewBox="0 0 \d+ \d+" width="1" height="1">[\s\S]*?<\/svg>/,
    )?.[0];
  const originalQrCode = qrCode(await qrSource());
  expect(originalQrCode).toBeDefined();
  const parseCount = () =>
    page.evaluate(() => {
      const count: unknown = Reflect.get(window, '__svgParseCount');
      return typeof count === 'number' ? count : -1;
    });

  for (const value of ['Name 1', 'Name 12', 'Name 123']) {
    const before = await parseCount();
    await name.fill(value);
    await expect.poll(() => informationSource(page)).toContain(value);
    await expect(download).toBeEnabled();
    expect((await parseCount()) - before).toBeLessThanOrEqual(5);
    await expect.poll(qrSource).toContain(value);
    expect(qrCode(await qrSource())).toBe(originalQrCode);
  }

  await page.getByText('Card templates', { exact: true }).click();
  const editor = page.getByRole('textbox', {
    name: 'Information face SVG',
    exact: true,
  });
  const template = await editor.inputValue();
  const before = await parseCount();
  await editor.fill(template.replace('</svg>', '<text>Updated</text></svg>'));
  await expect(download).toBeDisabled();
  expect((await parseCount()) - before).toBeLessThanOrEqual(5);
  await editor.fill('<svg>');
  await editor.fill(template.replace('</svg>', '<text>Updated</text></svg>'));
  await expect(download).toBeDisabled();
  await expect(download).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(await informationSource(page)).toContain('Updated');
});

test('validates templates against the current game name', async ({ page }) => {
  await openExport(page);
  await page.getByText('Card templates', { exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Information face SVG', exact: true })
    .fill('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {{gameName}} 60" />');
  const download = page.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  await expect(download).toBeDisabled();
  await page.getByText('Print settings', { exact: true }).click();
  const name = page.getByRole('textbox', { name: 'Game name', exact: true });
  await name.fill('60');
  await expect(download).toBeEnabled();
  await name.fill('0');
  await expect(download).toBeDisabled();
  await expect(page.getByText('Validating card templates…')).toBeVisible();
  await name.fill('60');
  await expect(download).toBeDisabled();
  await expect(download).toBeEnabled();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await name.fill('0');
  await expect(page.getByRole('alert')).toContainText('Enter valid SVG');
  await expect(download).toBeDisabled();
});

test('a later formula failure blocks export even while another valid card is previewed', async ({ page }) => {
  await openExport(page);
  await page.getByText('Card templates', { exact: true }).click();
  const code = page.getByRole('textbox', {
    name: 'Information face SVG',
    exact: true,
  });
  const template = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><text>{{= 1 / year}}</text></svg>';
  await code.fill(template);
  const error = page.getByRole('alert');
  await expect(error).toContainText('Collection B (set-b) · Card "00001" · Information face · Position 2');
  await expect(error).toContainText('Invalid formula');
  await expect(page.getByRole('img', { name: 'Information face preview', exact: true })).toBeVisible();
  const download = page.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  await expect(download).toBeDisabled();
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Information face preview', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(page.getByRole('img', { name: 'Information face preview', exact: true })).toBeVisible();
  await expect(download).toBeDisabled();
  await code.fill(template.replace('1 / year', '1 / (year + 1)'));
  await expect(error).toHaveCount(0);
  await expect(download).toBeEnabled();
});

for (const missing of [
  {
    name: 'SKU',
    sku: '',
    number: '00001',
    message: 'The collection SKU is empty',
  },
  {
    name: 'card number',
    sku: 'set-b',
    number: '',
    message: 'The card number is empty',
  },
]) {
  test(`accepts import but blocks export for a later missing ${missing.name}`, async ({ page }) => {
    await openExport(page, missing.sku, missing.number);
    await expect(page.getByRole('alert')).toContainText('Collection B');
    await expect(page.getByRole('alert')).toContainText('QR face · Position 2');
    await expect(page.getByRole('alert')).toContainText(missing.message);
    await expect(page.getByRole('button', { name: 'Download card PDF', exact: true })).toBeDisabled();
  });
}

test('blocks export for a later card with a special URL path segment', async ({ page }) => {
  await openExport(page, '..', '00001');
  await expect(page.getByRole('alert')).toContainText('Collection B');
  await expect(page.getByRole('alert')).toContainText('QR face · Position 2');
  await expect(page.getByRole('alert')).toContainText('. and .. are not allowed');
  await expect(page.getByRole('button', { name: 'Download card PDF', exact: true })).toBeDisabled();
});

test('reports a later image decode failure with card context and never offers a partial PDF', async ({ page }) => {
  await page.addInitScript(() => {
    const decode = HTMLImageElement.prototype.decode;
    let renders = 0;
    HTMLImageElement.prototype.decode = async function () {
      renders += 1;
      if (renders === 3) throw new DOMException('Decoding failed', 'EncodingError');
      await decode.call(this);
    };
  });
  await openExport(page);
  let downloads = 0;
  page.on('download', () => {
    downloads += 1;
  });
  await page.getByRole('button', { name: 'Download card PDF', exact: true }).click();
  const error = page.getByRole('alert');
  await expect(error).toContainText('Collection B (set-b) · Card "00001" · Information face · Position 2');
  await expect(error).toContainText('Could not render this face as an image');
  await expect(page.getByRole('link', { name: 'Download PDF again', exact: true })).toHaveCount(0);
  await expect(page.getByText('PDF ready.', { exact: true })).toHaveCount(0);
  expect(downloads).toBe(0);
});
