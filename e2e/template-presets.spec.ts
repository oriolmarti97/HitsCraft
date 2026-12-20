import { expect, test } from '@playwright/test';

test('loads template pairs, preserves edits, and resets each face to the selected pair', async ({
  page,
}) => {
  await page.goto('/');
  const example = await page
    .getByRole('region', { name: 'JSON format' })
    .locator('pre code')
    .innerText();
  const file = {
    name: 'templates.json',
    mimeType: 'application/json',
    buffer: Buffer.from(example),
  };
  await page.getByLabel('Choose JSON file').setInputFiles(file);
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  const configure = page.getByRole('button', {
    name: 'Prepare export',
    exact: true,
  });
  await configure.click();
  await page.getByText('Card templates', { exact: true }).click();

  const picker = page.getByRole('combobox', {
    name: 'Template pair',
    exact: true,
  });
  const information = page.getByRole('textbox', {
    name: 'Information face SVG',
    exact: true,
  });
  const qr = page.getByRole('textbox', { name: 'QR face SVG', exact: true });
  const originalInformation = await information.inputValue();
  const originalQr = await qr.inputValue();
  const informationPreview = page.getByRole('img', {
    name: 'Information face preview',
  });
  const qrPreview = page.getByRole('img', { name: 'QR face preview' });
  const originalInformationPreview =
    (await informationPreview.getAttribute('src')) ?? '';
  const originalQrPreview = (await qrPreview.getAttribute('src')) ?? '';
  const previewColors = () =>
    informationPreview.evaluate((image) => {
      const url = image.getAttribute('src') ?? '';
      const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1));
      const document = new DOMParser().parseFromString(svg, 'image/svg+xml');
      return [...document.querySelectorAll('stop')].map((stop) =>
        stop.getAttribute('stop-color'),
      );
    });
  const originalColors = await previewColors();

  await page
    .getByRole('button', { name: 'Back to review', exact: true })
    .click();
  const year = page.getByRole('textbox', {
    name: 'Year, card 00001',
    exact: true,
  });
  const originalYear = await year.inputValue();
  await year.fill('1999');
  await configure.click();
  await page.getByText('Card templates', { exact: true }).click();
  await expect(information).toHaveValue(originalInformation);
  await expect.poll(previewColors).not.toEqual(originalColors);
  await expect(informationPreview).not.toHaveAttribute(
    'src',
    originalInformationPreview,
  );
  await expect(qrPreview).toHaveAttribute('src', originalQrPreview);
  await page
    .getByRole('button', { name: 'Back to review', exact: true })
    .click();
  await year.fill(originalYear);
  await configure.click();
  await page.getByText('Card templates', { exact: true }).click();
  await expect.poll(previewColors).toEqual(originalColors);
  await expect(informationPreview).toHaveAttribute(
    'src',
    originalInformationPreview,
  );
  await expect(picker).toHaveValue('plum-teal');
  await expect(picker.getByRole('option')).toHaveText([
    'Plum & teal',
    'Midnight & gold',
  ]);
  await picker.selectOption({ label: 'Midnight & gold' });
  await expect(information).not.toHaveValue(originalInformation);
  await expect(qr).not.toHaveValue(originalQr);
  const alternateInformation = await information.inputValue();
  const alternateQr = await qr.inputValue();
  const editedInformation = alternateInformation.replace(
    '{{song}}',
    'Custom song',
  );
  const editedQr = alternateQr.replace('fill="#e9c779"', 'fill="#abcdef"');
  await information.fill(editedInformation);
  await qr.fill(editedQr);
  const informationEditorPreview = page.getByRole('img', {
    name: 'Information face editor preview',
  });
  const qrEditorPreview = page.getByRole('img', {
    name: 'QR face editor preview',
  });
  await expect(informationEditorPreview).toBeVisible();
  await expect(qrEditorPreview).toBeVisible();
  await expect(informationEditorPreview).toHaveAttribute(
    'src',
    (await informationPreview.getAttribute('src')) ?? '',
  );
  await expect(qrEditorPreview).toHaveAttribute(
    'src',
    (await qrPreview.getAttribute('src')) ?? '',
  );
  await expect(
    page.getByRole('img', { name: 'Information face preview' }),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'QR face preview' }),
  ).toBeVisible();

  await page
    .getByRole('button', { name: 'Back to review', exact: true })
    .click();
  await configure.click();
  await page.getByText('Card templates', { exact: true }).click();
  await expect(picker).toHaveValue('midnight-gold');
  await expect(information).toHaveValue(editedInformation);
  await expect(qr).toHaveValue(editedQr);
  await page
    .getByRole('region', { name: 'Information face SVG', exact: true })
    .getByRole('button', { name: 'Reset template', exact: true })
    .click();
  await expect(information).toHaveValue(alternateInformation);
  await expect(qr).toHaveValue(editedQr);
  await page
    .getByRole('region', { name: 'QR face SVG', exact: true })
    .getByRole('button', { name: 'Reset template', exact: true })
    .click();
  await expect(qr).toHaveValue(alternateQr);

  await information.fill('<svg>');
  await qr.fill('<svg>');
  await expect(
    page
      .getByRole('region', { name: 'Information face SVG' })
      .getByText('Enter valid SVG', { exact: false }),
  ).toBeVisible();
  await expect(informationEditorPreview).toHaveCount(0);
  const download = page.getByRole('button', {
    name: 'Download card PDF',
    exact: true,
  });
  await expect(download).toBeDisabled();
  await picker.selectOption({ label: 'Plum & teal' });
  await expect(information).toHaveValue(originalInformation);
  await expect(qr).toHaveValue(originalQr);
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(download).toBeEnabled();

  await picker.selectOption({ label: 'Midnight & gold' });
  await information.fill(editedInformation);
  await qr.fill(editedQr);
  await page
    .getByRole('button', { name: 'Back to review', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Back to selection', exact: true })
    .click();
  await page.getByRole('button', { name: 'Change file', exact: true }).click();
  await page.getByLabel('Choose JSON file').setInputFiles(file);
  await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
  await page.getByRole('button', { name: 'Review selected cards' }).click();
  await configure.click();
  await page.getByText('Card templates', { exact: true }).click();
  await expect(picker).toHaveValue('plum-teal');
  await expect(information).toHaveValue(originalInformation);
  await expect(qr).toHaveValue(originalQr);
});
