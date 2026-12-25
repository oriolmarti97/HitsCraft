export const locale = 'en';

const numberFormatter = new Intl.NumberFormat(locale);

export const messages = {
  information: {
    license: 'License',
    help: 'Help',
    about: 'About',
    aboutPurpose:
      'HitsCraft creates custom printable music cards designed for use with the official Hitster app. Import a JSON collection or create one manually, select songs, edit their displayed details, and export a double-sided PDF with customizable card designs.',
    aboutFormat:
      'The JSON format matches the data on the Hitster website, with an additional HitsCraftData attribute on each card for its song, artist, and year.',
    aboutQr:
      'Each QR code links to a Hitster card using its locale, collection SKU, and card number. These must identify an existing card supported by Hitster. Editing the printed song information does not change the track opened by the QR code.',
    aboutPrivacy:
      'Your collections and card data are processed locally in your browser. Changes are kept in memory and are lost when you close or reload the page.',
    collaborators: 'Collaborators',
    noCollaborators: 'No collaborators listed yet.',
    repository: 'GitHub',
    close: 'Close',
    licenseNotice:
      'HitsCraft is licensed under the GNU Affero General Public License, version 3 or any later version.',
    licenseSummary:
      'This free software license allows you to use, modify, and share the software. It requires source code to remain available under the same license when distributing modified versions or making them available to users over a network.',
    licenseFsfLink: 'GNU AGPL on the Free Software Foundation website',
    footerNavigation: 'Footer',
  },
  help: {
    jsonTitle: 'Getting a JSON file',
    jsonDownload: 'Download the original Hitster gameset database:',
    jsonDownloadLink: 'Hitster gameset database (JSON)',
    jsonPrepare:
      'Use HitsCraftJSON to add the song information required by HitsCraft:',
    jsonProjectLink: 'HitsCraftJSON on GitHub',
    jsonAlternative:
      'Alternatively, use your own script and data source to add HitsCraftData to each card, with string fields song, author, and year. The import screen shows the expected JSON structure.',
    qrTitle: 'QR code URLs',
    qrIntro: 'QR codes use the same URL format as the official Hitster games:',
    qrDetails:
      'The locale is chosen in Print settings; collection is the collection SKU and cardnum is the card number. HitsCraft does not check whether the SKU or card number identifies a valid Hitster card, so verify them before printing.',
    templatesTitle: 'Editing card templates',
    templatesIntro:
      'After selecting and reviewing cards, choose Prepare export and open Card templates.',
    templatesSelect:
      'Choose a template pair to load both faces. Selecting another pair replaces edits on both faces.',
    templatesEdit:
      'Edit the SVG for each face. Use the previews to check your changes and the Available placeholders guide to insert card data and the QR code.',
    templatesReset:
      'Choose Reset template to restore that face from the selected pair. Advanced contains examples for wrapping long text and using calculations.',
    templatesPersistence:
      'Template edits remain available while navigating within the current session, but reset when you load a new file or reload the page.',
    contributeTitle: 'Contributing',
    contributeIntro:
      'Visit the GitHub repository to report a problem, suggest an improvement, or contribute changes through a pull request.',
    repository: 'HitsCraft on GitHub',
  },
  import: {
    title: 'Import card collections',
    introduction:
      'Create printable music cards for Hitster-style games. Import a card collection or start from scratch, choose your songs, and prepare a double-sided PDF with song information and QR codes.',
    stepHelp:
      'Start by loading a JSON collection or creating an empty catalog. You can add cards before selecting what to print.',
    chooseFile: 'Choose JSON file',
    dropHint: 'Drag and drop a JSON file here, or choose a file.',
    oneFile: 'Drop exactly one JSON file.',
    startManual: 'Start without a file',
    backToSelection: 'Back to selection',
    reading: 'Reading file…',
    opened: (name: string) => `Opened ${name}`,
    invalidJson: 'The file does not contain valid JSON.',
    invalidField: (field: string) =>
      `The field “${field}” is missing or invalid.`,
    readError: 'The file could not be read.',
  },
  format: {
    title: 'JSON format',
    description:
      'Use Unix time in seconds for updated_on. Keep CardNumber and year in quotes.',
    collection: 'Example Collection',
    language: 'English',
    song: 'Example Song',
    author: 'Example Artist',
  },
  manual: {
    addCollection: 'Add collection',
    createCollection: 'Create collection',
    collectionName: 'Collection name',
    skuHelp: 'The SKU is used in each card’s Hitster QR link.',
    addCard: 'Add card',
    createCard: 'Create card',
    numberHelp: 'The card number is used in its Hitster QR link.',
  },
  catalog: {
    collections: 'Collections',
    cards: 'Cards',
    updated: 'Last updated',
    empty: 'This file contains no collections.',
  },
  selection: {
    title: 'Select cards',
    stepHelp:
      'Choose the cards to include, individually or by collection. You can also add collections and cards before moving on to review.',
    changeFile: 'Change file',
    all: 'Select all',
    collection: 'Select collection',
    collectionLabel: (name: string) => `Select collection ${name}`,
    column: 'Select',
    cardLabel: (song: string, number: string) =>
      `Select ${song}, card ${number}`,
  },
  gameset: {
    sku: 'SKU',
    language: 'Language',
    count: (count: number) =>
      count === 1 ? '1 card' : `${numberFormatter.format(count)} cards`,
    number: 'Card number',
    song: 'Song',
    author: 'Artist',
    year: 'Year',
    spotify: 'Spotify ID',
    empty: 'This collection contains no cards.',
  },
  review: {
    prepareExport: 'Prepare export',
    statisticsTitle: 'Field lengths',
    statisticsHelp:
      'Lengths count Unicode code points, including spaces. Empty fields have length zero.',
    allRows: 'All cards',
    includedRows: 'Included cards',
    field: 'Field',
    minimum: 'Minimum',
    maximum: 'Maximum',
    average: 'Average',
    noRows: 'No cards',
    continue: 'Review selected cards',
    title: 'Review cards',
    stepHelp:
      'Check the selected cards and edit their song, artist, or year. Uncheck any you do not want to include, then prepare the export.',
    include: 'Include',
    collection: 'Collection',
    fieldLabel: (field: string, number: string) => `${field}, card ${number}`,
    includeLabel: (number: string) => `Include card ${number}`,
  },
  duplicates: {
    detect: 'Detect duplicates',
    label: 'Duplicate',
    title: 'Duplicate report',
    pagination: 'Duplicate pages',
    bySpotify: 'Match by Spotify ID',
    bySong: 'Match by song title',
    complete: 'Complete match (song, artist and year)',
    partial: 'Partial match (song title only)',
    missing: 'Not provided',
    none: 'No duplicates found among included cards.',
    found: (count: number) =>
      `${numberFormatter.format(count)} duplicate ${count === 1 ? 'group' : 'groups'} found among included cards.`,
    row: (
      position: number,
      song: string,
      collection: string,
      sku: string,
      number: string,
    ) =>
      `Row ${numberFormatter.format(position)} · ${song} · ${collection} (${sku}) · Card ${number}`,
  },
  pagination: {
    first: 'First page',
    previous: 'Previous page',
    next: 'Next page',
    last: 'Last page',
    page: 'Page',
    of: (total: number) => `of ${numberFormatter.format(total)}`,
    go: 'Go',
  },
  pdf: {
    configure: 'Configure export',
    stepHelp:
      'Preview the card faces and download the PDF. Below, configure the card design and print layout before exporting.',
    printSettings: 'Print settings',
    previewTitle: 'Card preview',
    previewHelp:
      'Each page shows one card with both faces, in export order. Check long titles and artist names for clipped text.',
    previewNavigation: 'Browse card previews',
    previewPosition: (
      position: number,
      total: number,
      collection: string,
      sku: string,
      number: string,
    ) =>
      `Page ${numberFormatter.format(position)} of ${numberFormatter.format(total)}: ${collection} (${sku}) · Card ${number}`,
    validationFailed: 'Fix the following card errors before exporting:',
    renderError:
      'Could not render this face as an image. Check the SVG template and browser support.',
    missingSku:
      'The collection SKU is empty. Correct it in the source JSON before importing again.',
    missingCardNumber:
      'The card number is empty. Correct it in the source JSON before importing again.',
    invalidIdentifiers:
      'The collection SKU or card number cannot be encoded in a QR URL.',
    cardError: (
      position: number,
      collection: string,
      sku: string,
      number: string,
      face: string,
      error: string,
    ) =>
      `${collection} (${sku}) · Card "${number}" · ${face} · Position ${numberFormatter.format(position)}: ${error}`,
    previewFaces: { information: 'Information face', qr: 'QR face' },
    backToReview: 'Back to review',
    gameName: 'Game name',
    gameNameHelp:
      'Use {{gameName}} in your templates to print this name. Leave blank to omit the game name.',
    qrLocale: 'QR URL locale',
    qrColor: 'QR color',
    qrColorHelp:
      'The QR background uses the inverse color. Dark colors provide better contrast for scanning; test your printed QR codes.',
    qrLocaleHelp:
      'Choose or enter the locale segment used in Hitster QR links, for example es or fr.',
    invalidQrLocale:
      'Enter a valid QR URL locale. The values . and .. are not allowed.',
    cardSize: 'Card size (mm)',
    cardSizeHelp:
      'Side length of each square card. The SVG designs scale to this size. Cards are centered on A4 with at least 10 mm of margin.',
    cardGap: 'Space between cards (mm)',
    cardGapHelp:
      'Space between adjacent cards, horizontally and vertically. Enter 0 for no space.',
    capacity: (columns: number, rows: number, total: number) =>
      `${numberFormatter.format(columns)} × ${numberFormatter.format(rows)} grid · ${numberFormatter.format(total)} cards per A4 sheet.`,
    invalidLayout:
      'Enter a finite card size greater than 0 and no larger than 190 mm, and a finite space between cards of at least 0 mm.',
    duplexMode: 'Double-sided printing',
    longEdge: 'Flip on long edge',
    shortEdge: 'Flip on short edge',
    title: 'Print cards',
    instructions: (
      size: number,
      capacity: number,
      mode: 'long-edge' | 'short-edge',
    ) =>
      `A4 · ${numberFormatter.format(size)} × ${numberFormatter.format(size)} mm cards · ${numberFormatter.format(capacity)} cards per sheet. Print double-sided, flip on the ${mode === 'long-edge' ? 'long' : 'short'} edge, at 100% scale.`,
    download: 'Download card PDF',
    generating: 'Generating PDF…',
    ready: 'PDF ready.',
    changedDuringGeneration:
      'PDF generation cancelled because cards or export settings changed. Generate a new PDF.',
    downloadAgain: 'Download PDF again',
    error:
      'Could not generate the PDF. Check the QR URL locale, collection SKU and card number, and that both SVG templates render correctly.',
  },
  templates: {
    title: 'Card templates',
    preset: 'Template pair',
    presetHelp:
      'Choosing a template loads both faces and replaces your SVG edits. Reset template restores that face from the selected pair.',
    presets: {
      'plum-teal': 'Plum & teal',
      'midnight-gold': 'Midnight & gold',
    },
    instructions:
      'Edit each face as static SVG. The default viewBox is a 60 × 60 design that scales to the chosen card size. Previews use the card selected in the card preview navigator. Use presentation attributes for SVG styling and XHTML inside foreignObject for wrapped text.',
    placeholderTitle: 'Available placeholders',
    placeholderHelp:
      'Use these fields on either face. Place {{qr}} inside an SVG element to position and size the generated code.',
    advancedTitle: 'Advanced',
    wrappingTitle: 'Long names',
    wrappingHelp:
      'Use an SVG foreignObject containing XHTML to wrap text. Define a CSS class once and reuse it for the artist and song. Set the size and position on each foreignObject; text beyond its height is clipped. Adjust font size and colors in the template.',
    wrappingExample: `<style>
  .card-text { height: 100%; display: flex; align-items: center;
    justify-content: center; text-align: center; overflow: hidden;
    overflow-wrap: anywhere; font-size: 3px; }
</style>
<foreignObject x="3" y="2" width="54" height="12">
  <div xmlns="http://www.w3.org/1999/xhtml" class="card-text">{{author}}</div>
</foreignObject>
<foreignObject x="4" y="38" width="52" height="11">
  <div xmlns="http://www.w3.org/1999/xhtml" class="card-text">{{song}}</div>
</foreignObject>`,
    calculationsTitle: 'Calculations',
    advancedHelp:
      'Use {{= expression}} in your SVG to calculate a numeric value. Expressions support year, cardNumber, numbers, parentheses, unary signs and +, -, *, / or %. Empty or nonnumeric values count as zero. Invalid calculations, including division by zero, prevent export.',
    advancedExamples: [
      {
        description: 'Vary a background hue by year and card number:',
        code: 'fill="hsl({{= (year * 17 + cardNumber % 31) % 360}}, 44%, 18%)"',
      },
      {
        description: 'Display the number of years since 1900:',
        code: '<text>{{= year - 1900 }}</text>',
      },
      {
        description: 'Vary a circle’s radius by card number:',
        code: '<circle r="{{= 5 + cardNumber % 4}}" />',
      },
    ],
    placeholderColumn: 'Placeholder',
    replacementColumn: 'Replaced with',
    placeholders: [
      {
        token: '{{song}}',
        description: 'Song title, including edits made in the review screen.',
      },
      {
        token: '{{author}}',
        description: 'Artist or author, including review edits.',
      },
      { token: '{{year}}', description: 'Year, including review edits.' },
      {
        token: '{{gameName}}',
        description:
          'The game name configured for this export. Empty when left blank.',
      },
      {
        token: '{{collectionName}}',
        description: 'The name of the card’s collection.',
      },
      {
        token: '{{collectionSku}}',
        description: 'The SKU of the card’s collection.',
      },
      {
        token: '{{cardNumber}}',
        description: 'The card number, preserving leading zeroes.',
      },
      {
        token: '{{spotifyId}}',
        description: 'The Spotify track ID for the card.',
      },
      {
        token: '{{qr}}',
        description:
          'A generated QR pointing to https://www.hitstergame.com/{locale}/{sku}/{cardNumber}. It occupies a 1 × 1 unit square with no surrounding margin; add any margin in the template.',
      },
    ],
    faces: { information: 'Information face SVG', qr: 'QR face SVG' },
    preview: (face: 'information' | 'qr') =>
      face === 'information' ? 'Information face preview' : 'QR face preview',
    editorPreview: (face: 'information' | 'qr') =>
      face === 'information'
        ? 'Information face editor preview'
        : 'QR face editor preview',
    reset: 'Reset template',
    errors: {
      invalidFormula: () =>
        'Invalid formula. Use numbers, year, cardNumber, parentheses and +, -, *, / or %.',
      invalidSvg: () =>
        'Enter valid SVG with an SVG namespace and a viewBox with positive dimensions.',
      unknownPlaceholder: (name: string) =>
        `Unknown template placeholder: ${name}.`,
    },
  },
};

export const formatNumber = (value: number) => numberFormatter.format(value);
