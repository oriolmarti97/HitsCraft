import { expect, test, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Pagination from './Pagination.svelte';

test.each([
  { name: 'First page', target: 1 },
  { name: 'Previous page', target: 2 },
  { name: 'Next page', target: 4 },
  { name: 'Last page', target: 8 },
])('navigates to $target with $name', async ({ name, target }) => {
  const onPageChange = vi.fn();
  const screen = await render(Pagination, {
    page: 3,
    totalPages: 8,
    label: 'Preview pages',
    onPageChange,
  });
  await screen.getByRole('button', { name, exact: true }).click();
  expect(onPageChange).toHaveBeenCalledExactlyOnceWith(target);
});

test('disables navigation at both ends and updates the page field', async () => {
  const screen = await render(Pagination, {
    page: 1,
    totalPages: 8,
    label: 'Preview pages',
    onPageChange: vi.fn(),
  });
  await expect
    .element(screen.getByRole('navigation', { name: 'Preview pages' }))
    .toBeVisible();
  await expect
    .element(screen.getByRole('button', { name: 'First page', exact: true }))
    .toBeDisabled();
  await expect
    .element(screen.getByRole('button', { name: 'Previous page', exact: true }))
    .toBeDisabled();
  await expect
    .element(screen.getByRole('button', { name: 'Next page', exact: true }))
    .toBeEnabled();
  await screen.rerender({ page: 8 });
  await expect
    .element(screen.getByRole('spinbutton', { name: 'Page', exact: true }))
    .toHaveValue(8);
  await expect
    .element(screen.getByRole('button', { name: 'First page', exact: true }))
    .toBeEnabled();
  await expect
    .element(screen.getByRole('button', { name: 'Next page', exact: true }))
    .toBeDisabled();
  await expect
    .element(screen.getByRole('button', { name: 'Last page', exact: true }))
    .toBeDisabled();
});

test('disables all navigation for a single page', async () => {
  const screen = await render(Pagination, {
    page: 1,
    totalPages: 1,
    label: 'Preview pages',
    onPageChange: vi.fn(),
  });
  for (const name of [
    'First page',
    'Previous page',
    'Next page',
    'Last page',
  ]) {
    await expect
      .element(screen.getByRole('button', { name, exact: true }))
      .toBeDisabled();
  }
});

test('submits a specific page and synchronizes the input after navigation', async () => {
  const onPageChange = vi.fn();
  const screen = await render(Pagination, {
    page: 1,
    totalPages: 8,
    label: 'Preview pages',
    onPageChange,
  });
  const input = screen.getByRole('spinbutton', { name: 'Page', exact: true });
  await input.fill('6');
  expect(onPageChange).not.toHaveBeenCalled();
  await screen.getByRole('button', { name: 'Go', exact: true }).click();
  expect(onPageChange).toHaveBeenCalledExactlyOnceWith(6);
  await screen.rerender({ page: 6 });
  await input.fill('');
  await screen.rerender({ page: 8 });
  await expect.element(input).toHaveValue(8);
});

test.each(['', '0', '-1', '9', '1.5'])(
  'does not navigate for invalid page input "%s"',
  async (value) => {
    const onPageChange = vi.fn();
    const screen = await render(Pagination, {
      page: 3,
      totalPages: 8,
      label: 'Preview pages',
      onPageChange,
    });
    const input = screen.getByRole('spinbutton', { name: 'Page', exact: true });
    await input.fill(value);
    await screen.getByRole('button', { name: 'Go', exact: true }).click();
    expect(input.element().matches(':invalid')).toBe(true);
    expect(onPageChange).not.toHaveBeenCalled();
  },
);
