# HitsCraft

HitsCraft is a browser-based tool for creating printable custom music cards compatible with the Hitster board game. Import a catalog or create one from scratch, choose and edit cards, and export a double-sided PDF with song information and QR codes.

[Try HitsCraft](https://hitscraft.oriolmarti.dev)

## What you can do

- Import a prepared catalog or create collections and cards from scratch.
- Select cards, edit song details, and check for duplicates.
- Customize both card faces with built-in designs or editable SVG templates.
- Preview and export a double-sided PDF for printing on A4 paper.

A prepared JSON catalog is strongly recommended, although you can also start from scratch. The [Hitster gameset database](https://hitster.jumboplay.com/hitster-assets/gameset_database.json) can be prepared for import with [HitsCraftJSON](https://github.com/oriolmarti97/HitsCraftJSON). The application includes help for importing catalogs and editing templates.

## Good to know

Catalog processing and PDF generation happen locally in your browser. Changes stay in memory, so reloading or closing the page loses them; the original JSON file is not modified.

QR codes link to Hitster using the collection SKU and card number. These must identify an existing Hitster card for the link to work, and HitsCraft does not check whether the link or track exists. Editing printed song details does not change the linked track.

Print at **100% / actual size** on A4, using the duplex mode selected in HitsCraft. Check the preview for clipped text and test alignment and QR scanning before printing a full set.

## Development and contributions

Use Node.js 22.13 or later within version 22, or Node.js 24 or later, and npm:

```sh
npm ci
npm run dev
```

The application uses Svelte 5, TypeScript, and Vite and can be deployed as a static site. `npm run build` writes the production site to `dist/`; `npm run preview` serves it locally.

To run the checks and tests, install Chromium for Playwright first:

```sh
npx playwright install chromium --only-shell
npm run check
npm run lint
npm run format:check
npm test
npm run test:e2e
```

To exercise the same production workflows on additional browser engines, run `npx playwright install firefox webkit` and `npm run test:e2e -- --browser=all`. The PDF test uses jsQR only in the test runner to check the URL in the downloaded file.

Run `npm run benchmark` for the local Chromium benchmark. It builds the app and logs JSON samples for synthetic catalogs through 10,000 cards. Allow several minutes and close other heavy applications. See [the engineering audit](AUDIT.md) for the methodology and limitations.

See [TODO.md](TODO.md) for contribution ideas and [AGENTS.md](AGENTS.md) for project conventions. The application also includes help for the import format and template editing.

## License

HitsCraft is licensed under the GNU Affero General Public License, version 3 or any later version (AGPL-3.0-or-later). See [LICENSE](LICENSE).
