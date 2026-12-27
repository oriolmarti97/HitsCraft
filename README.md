# HitsCraft

HitsCraft is a browser-based project for custom music cards. The import screen validates a JSON file, then opens the selection screen with the cards grouped by gameset.

The footer provides access to the license, help, application information, collaborators, and the GitHub repository. The information dialogs preserve the current work.

Collaborators are listed in `src/collaborators.ts`. Each entry has a name, a profile URL, and a list of contributions, each with a date or period and a description.

Help explains how to obtain and prepare a JSON file, how QR URLs are constructed, how to edit card templates, and how to contribute to the project.

## Development

Use Node.js 22.13+ or 24+ and npm. If you use nvm, run `nvm use 22` to select an installed Node.js 22 release.

```sh
npm ci
npm run dev
```

## Import format

The JSON format matches the data on the Hitster website, with an additional `HitsCraftData` attribute on each card for its song, artist, and year.

Start without a file to create an empty catalog, or import an existing one. On the selection screen, add collections and cards. Card song, artist, and year can be edited on the review screen. A collection needs a name and SKU, and a card needs a card number. Other card fields and the collection language can be left empty. The SKU and card number are used in Hitster QR links, so the resulting address depends on the values entered. Changes are held in memory and do not modify the source JSON.

The import view shows a complete example JSON file. Choose a file with the file picker or drag and drop one file onto the import panel. Both methods use the same local validation.

The root object has `updated_on` (Unix time in seconds) and a `gamesets` array. Each gameset needs a string `sku` and a `gameset_data` object with string `gameset_name`, string `gameset_language`, and a `cards` array.

Each card needs string fields `CardNumber` and `Spotify`, and a `HitsCraftData` object with string fields `song`, `author`, and `year`. Keep the card number as a string to preserve leading zeroes.

Empty gameset and card arrays are valid. The viewer initially displays gamesets and cards in the order they appear in the file.

## Card selection

Use the checkboxes to select individual cards, all cards in a collection, or all cards in the file. You can deselect individual cards after selecting their collection. A mixed checkbox indicates a partial selection.

Click any column header to sort that collection, and click it again to reverse the order. Each Spotify ID links to its track in a new tab.

Use **Change file** to return to the import screen and **Back to selection** to continue with the current file and selection. Opening a valid file clears the selection.

## Card review

Choose **Review selected cards** to open a single table containing the selected cards. Each row starts included and lets you edit the song, artist, and year or uncheck its inclusion checkbox. Years remain text, matching the import format.

Open **Field lengths** to compare minimum, maximum, and average lengths for all reviewed cards and the currently included cards. The report updates as fields and inclusion change. It covers the collection name, SKU, card number, song, artist, and year. Lengths count Unicode code points, including spaces, and empty values count as zero.

Use **Back to selection** to adjust the original selection. Returning to review retains edits and inclusion choices, including for cards temporarily deselected while reviewing other cards. Cards reviewed for the first time are included by default. Importing another valid file or starting without a file clears the review data. Reloading or closing the page also loses this in-memory state.

Click any review column header to sort the table, and click it again to reverse the order. Sorting uses the current edited values and inclusion choices.

Choose **Detect duplicates** to review repeated Spotify IDs and song titles among included rows, one group per page. Each group identifies its matching criterion. Spotify IDs must match exactly, including case. Song titles match ignoring case and surrounding whitespace. Empty IDs or titles are skipped. A title group is omitted when all its cards share the same nonempty Spotify ID, since that match is already reported by ID. A song group is a complete match when every title, artist, and year matches ignoring case and surrounding whitespace; missing artist or year makes it partial. Otherwise it is a partial match. The report shows each row and its artist and year for song matches. Use its checkboxes to change inclusion in the main table. Groups remain available until detection is run again; the count and table highlights reflect the currently included rows.

## Printable cards

Choose **Prepare export** in the review screen to open the export settings for the currently included rows in their displayed order. Enter a **Game name** to print it through `{{gameName}}`. The card’s collection name is available separately through `{{collectionName}}`. Leaving the game name blank produces an empty `{{gameName}}` value. Use **Back to review** to adjust the cards. The game name is retained while navigating and cleared when importing a new valid file.

The export screen shows the download button and previews of both faces. Each preview page shows one card with both faces, in export order. Use **First page**, **Previous page**, **Next page**, or **Last page** to navigate, or enter a **Page** number and press **Go** or Enter to jump directly. Page numbers must be whole numbers from 1 to the total; invalid input leaves the displayed card unchanged. The preview identifies its position, collection, SKU, and card number. Preparing export starts the navigator at the first included card. Both template-editor previews follow the same selected card. Open **Print settings** to adjust the game name, QR URL locale, card size, spacing and duplex mode. Choose a suggested locale or enter another value; it replaces `es` in the QR URL, and defaults to `es`. The value is retained while navigating and resets when importing a new valid file. Open **Card templates** to choose and edit the SVG designs; each editor also shows its face below the code.

Choose **Download card PDF** on the configuration screen to export using the edited song, artist, and year. Each square card has the review information on one face and a QR code on the other. The QR encodes `https://www.hitstergame.com/{locale}/{sku}/{CardNumber}`, using the configured locale, collection SKU and card number, preserving leading zeroes.

All included cards are checked for QR identifiers and capacity, SVG structure, placeholders, and formulas before downloading is enabled. The SKU and card number cannot be `.` or `..`, since browsers treat these as special URL path segments. Templates are validated one card at a time without retaining every generated SVG; only the selected card's faces are generated for preview. Validation is reused when the game name changes in isolated text or attribute values; templates that place it elsewhere may require each affected card to be checked again. When validation is pending, the download button remains disabled until the current inputs have been checked. Errors identify the collection, SKU, card number, position, and affected face, even when another card is being previewed. Browser image decoding and PDF image embedding are checked during generation, with the same card context on failure. These checks do not detect clipped text or establish QR scan/playback success; inspect each card visually before printing.

The **PDF ready** status and **Download PDF again** link apply only to the inputs used for that export. Changing cards, templates, or print settings removes the previous download link and ready status. Changing inputs during generation or leaving the export screen cancels generation between rendering and embedding steps, without processing the remaining cards. A rendering or compression operation already in progress may finish before cancellation is observed. No outdated result is downloaded; generate a new PDF with the current inputs.

Choose the **Card size (mm)** as the side length of each square card. A4 portrait sheets use a centered grid with a minimum 10 mm margin, and the capacity updates automatically. For example, 60 mm cards fit 12 per sheet and 70 mm cards fit 6. Enter a finite positive size up to 190 mm. The SVG designs scale proportionally to the selected physical size and rasterize at 300 dpi.

Set **Space between cards (mm)** to add a horizontal and vertical gap for cutting. The grid remains centered, and capacity adjusts to the selected size and gap. For example, 60 mm cards with a 6 mm gap fit 8 per sheet. The default gap is 0 mm. The gap applies to both sides and is retained while navigating; importing a new valid file restores the default.

Choose **Double-sided printing** with either **Flip on long edge** or **Flip on short edge**. Each sheet has an information page followed by a QR page. The back positions mirror horizontally for long-edge flipping and vertically for short-edge flipping. Partially filled sheets keep the empty positions aligned. Light gray cutting lines follow each card edge and extend to the edges of the sheet. The defaults are 60 mm cards and long-edge flipping.

Print at **100% / actual size**, on **A4**, with the **same duplex mode** chosen in the export configuration. The PDF requests these viewer preferences, and the print dialog must use the same settings. Physical alignment depends on the printer. Both SVG faces use browser fonts to support Unicode text.

`src/printing/layout.ts` contains the sheet geometry and duplex placement, `template-presets.ts` defines the built-in templates, `svg-templates.ts` processes and validates them, `template.ts` renders each face, and `pdf.ts` assembles the sheets. PDF generation runs locally using the application assets already loaded in the browser.

## SVG templates

Choose a **Template pair** in the export configuration to load both SVG faces. **Plum & teal** uses a gradient information face and a teal QR face. **Midnight & gold** uses a solid information background and a gold QR face. Changing the selection replaces both editors, including any edits.

The information and QR faces remain independently editable, each with a live preview using the card selected in the preview navigator. Each **Reset template** button restores that face from the selected pair. The selected pair and SVG edits survive navigation and reset to the original design when importing a new valid file. Built-in pairs are defined in `src/printing/template-presets.ts`; the first pair is the default. Their displayed names are in `src/locales/en.ts`.

Both built-in information faces use colors derived from the reviewed year and original card number. The year determines the base hue, and the card number adds a small variation so cards from the same year stay visually related. The same values always produce the same colors, regardless of sorting or selection. Blank or nonnumeric values also produce deterministic colors. The palette uses dark tones for contrast with the built-in light text. Editing a year updates its card's colors in previews and PDF exports.

The default information face has a gradient with the artist at the top, a large centered year, the song underneath, and the game name in small type at the bottom left. The QR face uses a separate teal gradient. Both built-in QR faces include an editable white rounded square behind the QR; adjust its color in the template if needed. The editor includes an **Available placeholders** reference with descriptions of every field, including identifiers omitted from the default design.

Both built-in information faces wrap artist and song text using XHTML inside SVG `foreignObject` elements. The font, alignment, wrapping and dimensions are editable directly in each template. Text exceeding the available height is clipped; review the preview for long titles.

The default `viewBox="0 0 60 60"` defines a 60 × 60 design that scales to the chosen card size. At a 60 mm card size, one design unit corresponds to one millimeter. Change positions, text sizes, colors, shapes, or gradients using SVG attributes. Use `tspan` for explicit line breaks and `textLength` with `lengthAdjust` to fit longer text. Text layout follows the SVG source. Review the preview when changing typography or placing text near the edges.

Available placeholders are `{{song}}`, `{{author}}`, `{{year}}`, `{{gameName}}`, `{{collectionName}}`, `{{collectionSku}}`, `{{cardNumber}}`, `{{spotifyId}}`, and `{{qr}}`. `{{collectionName}}` and `{{collectionSku}}` come from the card’s collection, while `{{gameName}}` is shared across the exported cards. Card values are XML-escaped. `{{qr}}` inserts a QR in a unit square without a quiet zone. Add any surrounding margin and background in the template; a clear margin helps scanners read the code. The QR color is configurable in print settings, and the space between its modules uses the inverse RGB color. The default is black on white. Some colors and inverted codes may be hard to scan, so test printed cards. The default QR face places the code inside a nested SVG at `x="14" y="14" width="32" height="32"`. Adjust that nested SVG to move or resize it.

Templates can calculate numeric values using `{{= expression}}`, for example `hsl({{= (year * 17 + cardNumber % 31) % 360}}, 44%, 18%)`. Expressions support `year`, `cardNumber`, numeric constants, parentheses, unary signs and `+`, `-`, `*`, `/`, `%`. Empty or nonnumeric card values are treated as zero. Invalid expressions and division by zero prevent export. The built-in SVGs contain their formulas so they can be edited directly.

Open **Advanced** in the template editor for a reusable CSS class example for long names and calculation examples, including displaying a calculated year and varying a shape's radius by card number.

Templates must be well-formed SVG with a positive viewBox. SVG elements, attributes and styles can be edited freely. The browser renders the SVG as an image for both preview and PDF: scripts do not run and external resources are generally unavailable in this context. Fonts use those available in the browser. Card values are escaped before insertion. Document type and entity declarations are rejected during parsing.

`pdf-lib` (MIT) creates the PDF, including precise page dimensions and print preferences. `qrcode` (MIT) encodes the QR modules. Both run in the browser. [pdf-lib documentation](https://pdf-lib.js.org/), [qrcode documentation](https://github.com/soldair/node-qrcode)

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

Playwright builds and serves the application with an explicit `/` base so the tests remain independent of the deployment path configured in Vite.

## License

HitsCraft is licensed under the GNU Affero General Public License, version 3 or any later version (AGPL-3.0-or-later). See [LICENSE.txt](LICENSE.txt) for the full text.

The license dialog includes the text from the [HTML version published by GNU](https://www.gnu.org/licenses/agpl-3.0-standalone.html), integrated into the application for offline access.
