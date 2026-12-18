# HitsCraft

HitsCraft is a browser-based project for custom music cards. The import screen validates a JSON file, then opens the selection screen with the cards grouped by gameset.

## Development

Use Node.js 22.13+ or 24+ and npm. If you use nvm, run `nvm use 22` to select an installed Node.js 22 release.

```sh
npm ci
npm run dev
```

## Import format

The import view shows a complete example JSON file.

The root object has `updated_on` (Unix time in seconds) and a `gamesets` array. Each gameset needs a string `sku` and a `gameset_data` object with string `gameset_name`, string `gameset_language`, and a `cards` array.

Each card needs string fields `CardNumber` and `Spotify`, and a `HitsCraftData` object with string fields `song`, `author`, and `year`. Keep the card number as a string to preserve leading zeroes.

Empty gameset and card arrays are valid. The viewer initially displays gamesets and cards in the order they appear in the file.

## Card selection

Use the checkboxes to select individual cards, all cards in a collection, or all cards in the file. You can deselect individual cards after selecting their collection. A mixed checkbox indicates a partial selection.

Click any column header to sort that collection, and click it again to reverse the order. Each Spotify ID links to its track in a new tab.

Use **Change file** to return to the import screen and **Back to selection** to continue with the current file and selection. Opening a valid file clears the selection.

## Card review

Choose **Review selected cards** to open a single table containing the selected cards. Each row starts included and lets you edit the song, artist, and year or uncheck its inclusion checkbox. Years remain text, matching the import format.

Use **Back to selection** to adjust the original selection. Returning to review retains edits and inclusion choices for cards that remain selected and includes newly added cards by default. Importing another valid file clears the review data.

Click any review column header to sort the table, and click it again to reverse the order. Sorting uses the current edited values and inclusion choices.

Choose **Detect duplicates** to list repeated Spotify IDs among included review rows. Matching is exact and case-sensitive, and empty IDs are skipped. The report identifies each matching row by its position, song, collection, SKU, and card number. Matching rows are also highlighted in the table and labeled **Duplicate**. Once opened, the report and highlights update as you edit or include rows. You decide which rows to keep using the inclusion checkboxes.

## Interface language

English interface messages are defined in `src/locales/en.ts`, including messages with values such as file names and card counts. The locale also controls date and number formatting. The HTML document declares English and uses HitsCraft as its title.

## Verification

```sh
npx playwright install chromium --only-shell
npm run check
npm run lint
npm run format:check
npm test
npm run test:e2e
```

`npm run build` generates the static site in `dist/`. Run `npm run preview` to serve the build locally.
