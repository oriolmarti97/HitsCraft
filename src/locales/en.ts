export const locale = 'en';

const numberFormatter = new Intl.NumberFormat(locale);

export const messages = {
  import: {
    title: 'Import card collections',
    chooseFile: 'Choose JSON file',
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
  catalog: {
    collections: 'Collections',
    cards: 'Cards',
    updated: 'Last updated',
    empty: 'This file contains no collections.',
  },
  selection: {
    title: 'Select cards',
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
    continue: 'Review selected cards',
    title: 'Review cards',
    include: 'Include',
    collection: 'Collection',
    fieldLabel: (field: string, number: string) => `${field}, card ${number}`,
    includeLabel: (number: string) => `Include card ${number}`,
  },
};

export const formatNumber = (value: number) => numberFormatter.format(value);
