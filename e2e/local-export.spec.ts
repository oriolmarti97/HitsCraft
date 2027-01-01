import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import { decodePDFRawStream, PDFDict, PDFDocument, PDFName, PDFNumber, PDFRawStream } from 'pdf-lib';
import jsQR from 'jsqr';

test('keeps SVG resources local and prints the encoded identifier in the downloaded QR', async ({ page }) => {
  await page.goto('/');
  const requests: string[] = [];
  await page.route(/^https?:/, async (route) => {
    requests.push(route.request().url());
    await route.abort();
  });
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.getByLabel('Choose JSON file').setInputFiles({
    name: 'unicode.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        updated_on: 0,
        gamesets: [
          {
            sku: 'à/b',
            gameset_data: {
              gameset_name: 'Local',
              gameset_language: 'ca',
              cards: [
                {
                  CardNumber: '00007 ?',
                  Spotify: '',
                  HitsCraftData: { song: '<b> & "title"', author: 'Artist', year: '2000' },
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
  await page.getByRole('button', { name: 'Prepare export' }).click();
  await page.getByText('Card templates', { exact: true }).click();
  await page.getByRole('textbox', { name: 'Information face SVG' }).fill(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
      <image href="https://example.invalid/{{song}}" width="5" height="5"/>
      <script>fetch('https://example.invalid/script')</script>
      <text x="5" y="30">{{song}}</text>
    </svg>`,
  );
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download card PDF' }).click();
  const pdf = await PDFDocument.load(await readFile(await (await pending).path()));
  expect(requests).toEqual([]);
  expect(errors).toEqual([]);
  const resources = pdf.getPage(1).node.Resources();
  if (!resources) throw new Error('Missing back page resources');
  const images = resources.lookup(PDFName.of('XObject'), PDFDict);
  expect(images.keys()).toHaveLength(1);
  const image = images.lookup(images.keys()[0]);
  if (!(image instanceof PDFRawStream)) throw new Error('Missing QR image');
  const size = Math.ceil((60 * 300) / 25.4);
  for (const key of ['Width', 'Height']) expect(image.dict.lookup(PDFName.of(key), PDFNumber).asNumber()).toBe(size);
  const rgb = decodePDFRawStream(image).decode();
  expect(rgb.length).toBe(size * size * 3);
  const pixels = new Uint8ClampedArray(size * size * 4);
  for (let i = 0, j = 0; i < rgb.length;) {
    pixels[j++] = rgb[i++];
    pixels[j++] = rgb[i++];
    pixels[j++] = rgb[i++];
    pixels[j++] = 255;
  }
  expect(jsQR(pixels, size, size)?.data).toBe('https://www.hitstergame.com/es/%C3%A0%2Fb/00007%20%3F');
});
