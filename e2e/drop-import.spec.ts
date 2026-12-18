import { expect, test } from '@playwright/test';

test('imports a dropped catalog and preserves the selection after invalid drops', async ({
  page,
}) => {
  await page.goto('/');
  const example = await page
    .getByRole('region', { name: 'JSON format' })
    .locator('pre code')
    .innerText();
  const panel = page.getByRole('region', { name: 'Import card collections' });
  const drop = async (files: { name: string; content: string }[]) => {
    await panel.evaluate((element, payload) => {
      const transfer = new DataTransfer();
      for (const file of payload)
        transfer.items.add(
          new File([file.content], file.name, { type: 'application/json' }),
        );
      element.dispatchEvent(
        new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          dataTransfer: transfer,
        }),
      );
      element.dispatchEvent(
        new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          dataTransfer: transfer,
        }),
      );
    }, files);
  };
  await page.context().setOffline(true);
  await drop([{ name: 'dropped.json', content: example }]);
  await expect(
    page.getByRole('heading', { name: 'Select cards' }),
  ).toBeFocused();
  await expect(page.getByRole('status')).toContainText('dropped.json');
  const card = page.getByRole('checkbox', {
    name: 'Select Example Song, card 00001',
  });
  await card.check();
  await page.getByRole('button', { name: 'Change file' }).click();
  await drop([{ name: 'broken.json', content: '{' }]);
  await expect(page.getByRole('alert')).toHaveText(
    'The file does not contain valid JSON.',
  );
  await expect(page.getByRole('status')).toContainText('dropped.json');
  await drop([
    { name: 'one.json', content: example },
    { name: 'two.json', content: example },
  ]);
  await expect(page.getByRole('alert')).toHaveText(
    'Drop exactly one JSON file.',
  );
  await page.getByRole('button', { name: 'Back to selection' }).click();
  await expect(card).toBeChecked();
  await page.getByRole('button', { name: 'Change file' }).click();
  await drop([{ name: 'new.json', content: example }]);
  await expect(page.getByRole('status')).toContainText('new.json');
  await expect(card).not.toBeChecked();
});
