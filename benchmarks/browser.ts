import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { stat } from 'node:fs/promises';
import { parseCatalog } from '../src/catalog.ts';

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } });
const browser = await chromium.launch();
try {
  const url = server.resolvedUrls?.local[0];
  if (!url) throw new Error('Missing preview URL');
  console.log(JSON.stringify({ node: process.version, chromium: browser.version() }));
  for (const count of [12, 48, 100, 1000, 5000, 10000]) {
    const groups = count >= 1000 ? 10 : 1;
    const json = JSON.stringify({
      updated_on: 0,
      gamesets: Array.from({ length: groups }, (_, g) => ({
        sku: 'sku' + g,
        gameset_data: {
          gameset_name: 'Col·lecció ' + g,
          gameset_language: 'ca',
          cards: Array.from({ length: count / groups }, (_, i) => ({
            CardNumber: String(i).padStart(5, '0'),
            Spotify: 'track' + g + '-' + Math.floor(i / 2),
            HitsCraftData: {
              song: '日本語 🎵 ' + (count - i) + 'x'.repeat(i % 80),
              author: 'Artist ' + g,
              year: String(1960 + (i % 65)),
            },
          })),
        },
      })),
    });
    for (let run = 1; run <= 3; run++) {
      const start = performance.now();
      parseCatalog(json);
      const parse = performance.now() - start;
      const page = await browser.newPage();
      const session = await page.context().newCDPSession(page);
      await page.goto(url);
      const timings = await page.evaluate(async (data) => {
        const times: Record<string, number> = {};
        const long: number[] = [];
        new PerformanceObserver((list) => long.push(...list.getEntries().map((e) => e.duration))).observe({
          type: 'longtask',
        });
        const frame = () =>
          new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
        const measure = async (name: string, action: () => void) => {
          const start = performance.now();
          action();
          await Promise.resolve();
          document.body.getBoundingClientRect();
          times[name] = performance.now() - start;
          await frame();
        };
        const click = (label: string) => {
          const button = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === label);
          if (!button || button.disabled) throw new Error(label);
          button.click();
        };
        const transfer = new DataTransfer();
        transfer.items.add(new File([data], 'catalog.json'));
        const start = performance.now();
        document.querySelector('.import-panel')?.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer }));
        while (!document.querySelector('.gameset')) {
          if (document.querySelector('[role=alert]') || performance.now() - start > 60000)
            throw new Error('Catalog import failed');
          await frame();
        }
        times.import = performance.now() - start;
        await measure('select', () => document.querySelector<HTMLInputElement>('.selection-control input')?.click());
        await measure('review', () => click('Review selected cards'));
        await measure('edit', () => {
          const input = document.querySelector<HTMLInputElement>('tbody input[type=text]');
          if (!input) throw new Error('No review input');
          input.value = 'Edited';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await measure('sort', () => click('Song'));
        await measure('detect', () => click('Detect duplicates'));
        await measure('remove', () => click('Remove duplicates'));
        const exportStart = performance.now();
        click('Prepare export');
        await frame();
        times.preview = performance.now() - exportStart;
        while (!document.querySelector('.pdf-export button:enabled')) {
          if (document.querySelector('[role=alert]') || performance.now() - exportStart > 60000)
            throw new Error('Validation failed');
          await frame();
        }
        times.ready = performance.now() - exportStart;
        times.longest = Math.max(0, ...long);
        return times;
      }, json);
      const exports = [];
      if (count <= 48) {
        const cards = Number(await page.locator('.preview-panel input[name=page]').getAttribute('max'));
        if (cards !== count / 2) throw new Error('Unexpected number of included cards');
        for (let i = 0; i < 3; i++) {
          const start = performance.now();
          const [download] = await Promise.all([
            page.waitForEvent('download'),
            page.getByRole('button', { name: 'Download card PDF' }).click(),
          ]);
          const bytes = (await stat(await download.path())).size;
          const ms = performance.now() - start;
          await session.send('HeapProfiler.collectGarbage');
          exports.push({ cards, ms, bytes, heap: (await session.send('Runtime.getHeapUsage')).usedSize });
        }
      }
      console.log(JSON.stringify({ count, run, parse, ...timings, exports }));
      await page.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
