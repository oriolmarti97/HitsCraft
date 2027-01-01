<script lang="ts">
  import { tick } from 'svelte';
  import brandIcon from './assets/hitscraft-icon.svg';
  import LicenseContent from './LicenseContent.svelte';
  import { SvelteMap, SvelteSet } from 'svelte/reactivity';
  import {
    CatalogFormatError,
    parseCatalog,
    type Card,
    type Catalog,
    type Gameset,
  } from './catalog';
  import GamesetTable from './GamesetTable.svelte';
  import CollectionEditor from './CollectionEditor.svelte';
  import JsonFormat from './JsonFormat.svelte';
  import PdfExport from './PdfExport.svelte';
  import Pagination from './Pagination.svelte';
  import TemplateEditor from './TemplateEditor.svelte';
  import Help from './Help.svelte';
  import Collaborators from './Collaborators.svelte';
  import { collaborators } from './collaborators';
  import {
    usesTemplatePlaceholder,
    type CardTemplates,
  } from './printing/svg-templates';
  import {
    defaultTemplatePreset,
    type TemplatePreset,
  } from './printing/template-presets';
  import {
    cardErrorMessage,
    createCardTemplateValidation,
    previewTemplate,
    validateCardIdentifiers,
    validateQrCapacity,
    type PreviewIssue,
    type PreparedTemplateValidation,
  } from './template-previews';
  import {
    createPrintLayout,
    defaultQrColor,
    defaultQrLocale,
    defaultPrintSettings,
    validQrLocale,
    type DuplexMode,
    type PrintableCard,
  } from './printing/layout';
  import ReviewTable, {
    type ReviewRow,
    type EditableField,
  } from './ReviewTable.svelte';
  import { formatNumber, locale, messages } from './locales/en';

  type Screen = 'import' | 'selection' | 'review' | 'export';
  type InformationPage = 'license' | 'help' | 'about' | 'collaborators';

  const dateFormatter = new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  });

  let loaded = $state.raw<{
    readonly name: string | null;
    readonly catalog: Catalog;
  } | null>(null);
  let selectedCards = $state.raw(new SvelteSet<Card>());
  let excludedCards = $state.raw(new SvelteSet<Card>());

  class EditableReviewRow implements ReviewRow {
    readonly source: Card;
    readonly gameset: ReviewRow['gameset'];
    card: Card;
    get included() {
      return !excludedCards.has(this.source);
    }

    constructor(source: Card, gameset: ReviewRow['gameset']) {
      this.source = source;
      this.gameset = gameset;
      this.card = $state.raw(source);
    }
  }

  const reviewedByCard = new WeakMap<Card, EditableReviewRow>();
  let reviewRows = $state.raw<readonly ReviewRow[]>([]);
  let exportCards = $state.raw<readonly PrintableCard[]>([]);
  let gameName = $state('');
  let qrLocale = $state(defaultQrLocale);
  let qrColor = $state(defaultQrColor);
  const qrLocales = ['br', 'ca', 'fr', 'de', 'hu', 'nl', 'nordics', 'pl', 'es'];
  let cardSize = $state<number | undefined>(defaultPrintSettings.cardSize);
  let cardGap = $state<number | undefined>(defaultPrintSettings.cardGap);
  let duplexMode = $state<DuplexMode>(defaultPrintSettings.duplexMode);
  const printSettings = $derived({
    cardSize: cardSize ?? Number.NaN,
    cardGap: cardGap ?? Number.NaN,
    duplexMode,
  });
  const printLayout = $derived(
    createPrintLayout(cardSize, cardGap ?? Number.NaN),
  );
  let templatePreset = $state.raw<TemplatePreset>(defaultTemplatePreset);
  let templates = $state.raw<CardTemplates>(defaultTemplatePreset.templates);
  let previewIndex = $state(0);
  let screen = $state<Screen>('import');
  const normalizedGameName = $derived(gameName.trim());
  const informationTemplate = $derived(templates.information);
  const qrTemplate = $derived(templates.qr);
  const identifierIssues = $derived(
    validateCardIdentifiers(exportCards, templates),
  );
  const informationInput = $derived({
    template: informationTemplate,
    cards: exportCards,
  });
  const qrInput = $derived({ template: qrTemplate, cards: exportCards });
  let informationResult = $state.raw<{
    readonly input: typeof informationInput;
    readonly validation: PreparedTemplateValidation;
  } | null>(null);
  let qrResult = $state.raw<{
    readonly input: typeof qrInput;
    readonly validation: PreparedTemplateValidation;
  } | null>(null);
  const informationValidation = $derived(
    informationResult?.input === informationInput
      ? informationResult.validation
      : null,
  );
  const qrValidation = $derived(
    qrResult?.input === qrInput ? qrResult.validation : null,
  );
  function scheduleTemplatePreparation(
    input: {
      readonly template: string;
      readonly cards: readonly PrintableCard[];
    },
    face: keyof CardTemplates,
    onComplete: (validation: PreparedTemplateValidation) => void,
  ): () => void {
    const preparation = createCardTemplateValidation(
      input.template,
      input.cards,
      face,
    );
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const processBatch = () => {
      if (cancelled) return;
      if (preparation.prepareNext(20)) onComplete(preparation.finish());
      else timer = setTimeout(processBatch, 0);
    };
    timer = setTimeout(processBatch, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }
  $effect(() => {
    const input = informationInput;
    if (screen !== 'export' || informationResult?.input === input) return;
    return scheduleTemplatePreparation(input, 'information', (validation) => {
      informationResult = { input, validation };
    });
  });
  $effect(() => {
    const input = qrInput;
    if (screen !== 'export' || qrResult?.input === input) return;
    return scheduleTemplatePreparation(input, 'qr', (validation) => {
      qrResult = { input, validation };
    });
  });
  const validationInput = $derived({
    information: informationValidation,
    qr: qrValidation,
    gameName: normalizedGameName,
  });
  let dependentResult = $state.raw<{
    readonly input: typeof validationInput;
    readonly issues: readonly PreviewIssue[];
  } | null>(null);
  const templateValidationPending = $derived(
    !validationInput.information ||
      !validationInput.qr ||
      ((validationInput.information.dependentCount > 0 ||
        validationInput.qr.dependentCount > 0) &&
        dependentResult?.input !== validationInput),
  );
  const templateIssues = $derived([
    ...(informationValidation?.immediate(normalizedGameName) ?? []),
    ...(qrValidation?.immediate(normalizedGameName) ?? []),
    ...(dependentResult?.input === validationInput
      ? dependentResult.issues
      : []),
  ]);
  // Timers let the browser process input between batches and discard stale work.
  $effect(() => {
    const input = validationInput;
    if (
      screen !== 'export' ||
      !input.information ||
      !input.qr ||
      (!input.information.dependentCount && !input.qr.dependentCount) ||
      dependentResult?.input === input
    )
      return;
    const information = input.information;
    const qr = input.qr;
    const batchSize = 20;
    const issues: PreviewIssue[] = [];
    let offset = 0;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const processBatch = () => {
      if (cancelled) return;
      issues.push(
        ...information.dependentChunk(input.gameName, offset, batchSize),
      );
      issues.push(...qr.dependentChunk(input.gameName, offset, batchSize));
      offset += batchSize;
      if (offset < Math.max(information.dependentCount, qr.dependentCount)) {
        timer = setTimeout(processBatch, 0);
      } else {
        dependentResult = { input, issues };
      }
    };
    timer = setTimeout(processBatch, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  });
  const capacityIssues = $derived(
    validateQrCapacity(templates, exportCards, qrLocale.trim()),
  );
  const exportIssues = $derived.by(() => {
    const issues = new SvelteMap<string, (typeof identifierIssues)[number]>();
    for (const issue of [
      ...identifierIssues,
      ...templateIssues,
      ...capacityIssues,
    ]) {
      const key = `${issue.position}-${issue.face}`;
      if (!issues.has(key)) issues.set(key, issue);
    }
    return [...issues.values()];
  });
  const selectedCard = $derived(exportCards[previewIndex]);
  const informationPreview = $derived.by(() => {
    const item = selectedCard;
    if (!item) return undefined;
    const needsQr = usesTemplatePlaceholder(informationTemplate, 'qr');
    return previewTemplate(
      informationTemplate,
      {
        ...item,
        gameName: usesTemplatePlaceholder(informationTemplate, 'gameName')
          ? gameName.trim()
          : '',
        qrLocale: needsQr ? qrLocale.trim() : undefined,
        qrColor: needsQr ? qrColor : undefined,
      },
      printLayout?.cardSize,
    );
  });
  const qrPreview = $derived.by(() => {
    const item = selectedCard;
    if (!item) return undefined;
    const needsQr = usesTemplatePlaceholder(qrTemplate, 'qr');
    return previewTemplate(
      qrTemplate,
      {
        ...item,
        gameName: usesTemplatePlaceholder(qrTemplate, 'gameName')
          ? gameName.trim()
          : '',
        qrLocale: needsQr ? qrLocale.trim() : undefined,
        qrColor: needsQr ? qrColor : undefined,
      },
      printLayout?.cardSize,
    );
  });
  const selectedPreview = $derived.by(() => {
    const item = exportCards[previewIndex];
    if (!item || !informationPreview || !qrPreview) return undefined;
    return {
      item,
      faces: {
        information: informationPreview,
        qr: qrPreview,
      },
    };
  });
  const templatePreviews = $derived(selectedPreview?.faces);
  let informationPage = $state<InformationPage>('license');
  let informationDialog = $state<HTMLDialogElement>();
  let screenHeading = $state<HTMLHeadingElement>();
  let error = $state('');
  let reading = $state(false);
  let draggingFile = $state(false);
  let importId = 0;
  const allCards = $derived(
    loaded?.catalog.gamesets.flatMap((gameset) => gameset.cards) ?? [],
  );

  async function showScreen(next: Screen) {
    error = '';
    if (screen === 'export' && next !== 'export') {
      exportCards = [];
      informationResult = null;
      qrResult = null;
      dependentResult = null;
    }
    screen = next;
    await tick();
    screenHeading?.focus();
  }

  function showInformation(page: InformationPage) {
    informationPage = page;
    informationDialog?.showModal();
  }

  function updateSelection(cards: readonly Card[], checked: boolean) {
    // Publish a batch once, keeping per-card reactivity for individual toggles.
    const selection =
      cards.length === 1 ? selectedCards : new SvelteSet(selectedCards);
    for (const card of cards) {
      if (checked) selection.add(card);
      else selection.delete(card);
    }
    selectedCards = selection;
  }

  function reviewSelection() {
    const rows: ReviewRow[] = [];
    for (const gameset of loaded?.catalog.gamesets ?? []) {
      const collection = { name: gameset.name, sku: gameset.sku };
      for (const card of gameset.cards) {
        if (!selectedCards.has(card)) continue;
        let row = reviewedByCard.get(card);
        if (!row) {
          row = new EditableReviewRow(card, collection);
          reviewedByCard.set(card, row);
        }
        rows.push(row);
      }
    }
    reviewRows = rows;
    void showScreen('review');
  }

  function editReviewCard(source: Card, field: EditableField, value: string) {
    const row = reviewedByCard.get(source);
    if (row) row.card = { ...row.card, [field]: value };
  }

  function includeReviewCards(sources: Iterable<Card>, included: boolean) {
    // Publish a single change even when thousands of duplicates are removed.
    const next = new SvelteSet(excludedCards);
    for (const source of sources) {
      if (included) next.delete(source);
      else next.add(source);
    }
    excludedCards = next;
  }

  function configureExport(cards: readonly PrintableCard[]) {
    exportCards = cards;
    previewIndex = 0;
    void showScreen('export');
  }

  function openCatalog(name: string | null, catalog: Catalog) {
    loaded = { name, catalog };
    selectedCards = new SvelteSet();
    excludedCards = new SvelteSet();
    reviewRows = [];
    exportCards = [];
    previewIndex = 0;
    gameName = '';
    qrLocale = defaultQrLocale;
    qrColor = defaultQrColor;
    cardSize = defaultPrintSettings.cardSize;
    cardGap = defaultPrintSettings.cardGap;
    duplexMode = defaultPrintSettings.duplexMode;
    templatePreset = defaultTemplatePreset;
    templates = defaultTemplatePreset.templates;
    return showScreen('selection');
  }

  function startManual() {
    importId += 1;
    reading = false;
    void openCatalog(null, {
      updatedOn: Math.floor(Date.now() / 1000),
      gamesets: [],
    });
  }

  function addCollection(gameset: Gameset) {
    if (!loaded) return;
    loaded = {
      ...loaded,
      catalog: {
        ...loaded.catalog,
        gamesets: [...loaded.catalog.gamesets, gameset],
      },
    };
  }

  function changeCollection(gameset: Gameset, cards: readonly Card[]) {
    if (!loaded) return;
    loaded = {
      ...loaded,
      catalog: {
        ...loaded.catalog,
        gamesets: loaded.catalog.gamesets.map((item) =>
          item === gameset ? { ...item, cards } : item,
        ),
      },
    };
  }

  async function importFile(file: File) {
    const currentImport = ++importId;
    error = '';
    reading = true;

    try {
      const text = await file.text();
      if (currentImport !== importId) return;
      await openCatalog(file.name, parseCatalog(text));
    } catch (problem) {
      if (currentImport === importId) {
        if (problem instanceof CatalogFormatError) {
          error =
            problem.field === null
              ? messages.import.invalidJson
              : messages.import.invalidField(problem.field);
        } else {
          error = messages.import.readError;
        }
      }
    } finally {
      if (currentImport === importId) {
        reading = false;
      }
    }
  }

  function chooseFile(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (file) void importFile(file);
  }

  function dropFile(event: DragEvent) {
    event.preventDefault();
    draggingFile = false;
    const files = event.dataTransfer?.files;
    if (!files || files.length !== 1) {
      importId += 1;
      reading = false;
      error = messages.import.oneFile;
      return;
    }
    const file = files.item(0);
    if (file) void importFile(file);
  }
</script>

<header class="site-header">
  <div class="container brand">
    <img class="brand-mark" src={brandIcon} alt="" width="36" height="38" />
    <h1>HitsCraft</h1>
  </div>
</header>

<main class="container">
  {#if screen === 'export' && loaded}
    <section class="catalog" aria-labelledby="export-title">
      <header class="selection-header">
        <h2 id="export-title" tabindex="-1" bind:this={screenHeading}>
          {messages.pdf.configure}
        </h2>
        <button
          type="button"
          class="navigation-control"
          onclick={() => showScreen('review')}
        >
          {messages.pdf.backToReview}
        </button>
      </header>
      <p class="step-help">{messages.pdf.stepHelp}</p>
      <PdfExport
        cards={exportCards}
        {gameName}
        {qrLocale}
        {qrColor}
        {templates}
        settings={printSettings}
        templatesValid={exportCards.length > 0 &&
          !templateValidationPending &&
          exportIssues.length === 0}
      />
      {#if templateValidationPending}
        <p role="status">{messages.pdf.validatingTemplates}</p>
      {/if}
      {#if exportIssues.length}
        <div class="error" role="alert">
          <p>{messages.pdf.validationFailed}</p>
          <ul>
            {#each exportIssues as issue (`${issue.position}-${issue.face}`)}
              <li>
                {cardErrorMessage(
                  issue.item,
                  issue.position,
                  issue.face,
                  issue.error,
                )}
              </li>
            {/each}
          </ul>
        </div>
      {/if}
      {#if templatePreviews && selectedPreview}
        <section class="preview-panel" aria-labelledby="preview-title">
          <h3 id="preview-title">{messages.pdf.previewTitle}</h3>
          <p>{messages.pdf.previewHelp}</p>
          <p role="status">
            {messages.pdf.previewPosition(
              previewIndex + 1,
              exportCards.length,
              selectedPreview.item.collection.name,
              selectedPreview.item.collection.sku,
              selectedPreview.item.card.number,
            )}
          </p>
          <div class="preview-grid">
            {#each ['information', 'qr'] as face (face)}
              {@const key = face === 'information' ? 'information' : 'qr'}
              {@const preview = templatePreviews[key]}
              <figure>
                <figcaption>{messages.pdf.previewFaces[key]}</figcaption>
                {#if preview.ok}
                  <img
                    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(preview.svg)}`}
                    alt={messages.templates.preview(key)}
                    width="300"
                    height="300"
                  />
                {:else}
                  <p class="error">{preview.error}</p>
                {/if}
              </figure>
            {/each}
          </div>
          <Pagination
            page={previewIndex + 1}
            totalPages={exportCards.length}
            label={messages.pdf.previewNavigation}
            onPageChange={(page) => {
              previewIndex = page - 1;
            }}
          />
        </section>
      {/if}
      {#if !printLayout}<p id="layout-error" class="error" role="alert">
          {messages.pdf.invalidLayout}
        </p>{/if}
      <details class="settings-panel">
        <summary>{messages.pdf.printSettings}</summary>
        <div class="export-settings">
          <label for="game-name">{messages.pdf.gameName}</label>
          <input
            id="game-name"
            type="text"
            bind:value={gameName}
            aria-describedby="game-name-help"
          />
          <p id="game-name-help">{messages.pdf.gameNameHelp}</p>
          <label for="qr-locale">{messages.pdf.qrLocale}</label>
          <input
            id="qr-locale"
            type="text"
            list="qr-locales"
            bind:value={qrLocale}
            aria-describedby={!validQrLocale(qrLocale)
              ? 'qr-locale-help qr-locale-error'
              : 'qr-locale-help'}
            aria-invalid={!validQrLocale(qrLocale)}
          />
          <datalist id="qr-locales">
            {#each qrLocales as value (value)}<option {value}></option>{/each}
          </datalist>
          <p id="qr-locale-help">{messages.pdf.qrLocaleHelp}</p>
          {#if !validQrLocale(qrLocale)}
            <p id="qr-locale-error" class="error">
              {messages.pdf.invalidQrLocale}
            </p>
          {/if}
          <label for="qr-color">{messages.pdf.qrColor}</label>
          <input
            id="qr-color"
            type="color"
            bind:value={qrColor}
            aria-describedby="qr-color-help"
          />
          <p id="qr-color-help">{messages.pdf.qrColorHelp}</p>
          <label for="card-size">{messages.pdf.cardSize}</label>
          <input
            id="card-size"
            type="number"
            min="0"
            max="190"
            step="any"
            bind:value={cardSize}
            aria-invalid={!printLayout}
            aria-describedby={!printLayout
              ? 'card-size-help layout-error'
              : 'card-size-help'}
          />
          <p id="card-size-help">{messages.pdf.cardSizeHelp}</p>
          <label for="card-gap">{messages.pdf.cardGap}</label>
          <input
            id="card-gap"
            type="number"
            min="0"
            step="any"
            bind:value={cardGap}
            aria-describedby={!printLayout
              ? 'card-gap-help layout-error'
              : 'card-gap-help'}
            aria-invalid={cardGap === undefined ||
              !Number.isFinite(cardGap) ||
              cardGap < 0}
          />
          <p id="card-gap-help">{messages.pdf.cardGapHelp}</p>
          {#if printLayout}
            <p>
              {messages.pdf.capacity(
                printLayout.columns,
                printLayout.rows,
                printLayout.cardsPerSheet,
              )}
            </p>
          {/if}
          <label for="duplex-mode">{messages.pdf.duplexMode}</label>
          <select id="duplex-mode" bind:value={duplexMode}>
            <option value="long-edge">{messages.pdf.longEdge}</option>
            <option value="short-edge">{messages.pdf.shortEdge}</option>
          </select>
        </div>
      </details>
      {#if templatePreviews}
        <details class="settings-panel">
          <summary>{messages.templates.title}</summary>
          <TemplateEditor
            {templates}
            preset={templatePreset}
            previews={templatePreviews}
            onPresetChange={(preset) => {
              templatePreset = preset;
              templates = preset.templates;
            }}
            onChange={(face, value) => {
              templates = { ...templates, [face]: value };
            }}
          />
        </details>
      {/if}
    </section>
  {:else if screen === 'review' && loaded}
    <section class="catalog" aria-labelledby="review-title">
      <header class="selection-header">
        <h2 id="review-title" tabindex="-1" bind:this={screenHeading}>
          {messages.review.title}
        </h2>
        <div class="import-actions">
          <button
            type="button"
            class="navigation-control"
            onclick={() => showScreen('selection')}
          >
            {messages.import.backToSelection}
          </button>
          <button
            type="submit"
            form="review-export"
            class="navigation-control primary"
            disabled={!reviewRows.some((row) => row.included)}
          >
            {messages.review.prepareExport}
          </button>
        </div>
      </header>
      <p class="step-help">{messages.review.stepHelp}</p>
      <ReviewTable
        rows={reviewRows}
        onEdit={editReviewCard}
        onInclude={includeReviewCards}
        onExport={configureExport}
      />
    </section>
  {:else if screen === 'selection' && loaded}
    {@const updatedAt = new Date(loaded.catalog.updatedOn * 1000)}
    <section class="catalog" aria-labelledby="selection-title">
      <header class="selection-header">
        <div>
          <h2 id="selection-title" tabindex="-1" bind:this={screenHeading}>
            {messages.selection.title}
          </h2>
          {#if loaded.name}<p class="file-status" role="status">
              {messages.import.opened(loaded.name)}
            </p>{/if}
        </div>
        <div class="import-actions">
          <button
            type="button"
            class="navigation-control"
            onclick={() => showScreen('import')}
          >
            {messages.selection.changeFile}
          </button>
          <button
            type="button"
            class="navigation-control primary"
            disabled={selectedCards.size === 0}
            onclick={reviewSelection}
          >
            {messages.review.continue}
          </button>
        </div>
      </header>
      <p class="step-help">{messages.selection.stepHelp}</p>

      <dl class="summary">
        <div>
          <dt>{messages.catalog.collections}</dt>
          <dd>{formatNumber(loaded.catalog.gamesets.length)}</dd>
        </div>
        <div>
          <dt>{messages.catalog.cards}</dt>
          <dd>{formatNumber(allCards.length)}</dd>
        </div>
        <div>
          <dt>{messages.catalog.updated}</dt>
          <dd>
            {#if Number.isFinite(updatedAt.getTime())}
              <time
                datetime={updatedAt.toISOString()}
                title={String(loaded.catalog.updatedOn)}
              >
                {dateFormatter.format(updatedAt)} UTC
              </time>
            {:else}
              {loaded.catalog.updatedOn}
            {/if}
          </dd>
        </div>
      </dl>

      {#if allCards.length > 0}
        <label class="selection-control">
          <input
            type="checkbox"
            checked={selectedCards.size === allCards.length}
            indeterminate={selectedCards.size > 0 &&
              selectedCards.size < allCards.length}
            onchange={(event) =>
              updateSelection(allCards, event.currentTarget.checked)}
          />
          {messages.selection.all}
        </label>
      {/if}

      <!-- Collection slots are stable throughout this screen: collections can only be appended. -->
      {#each loaded.catalog.gamesets as gameset, index (index)}
        <GamesetTable
          {gameset}
          {selectedCards}
          onSelectionChange={updateSelection}
          onAddCard={(card) =>
            changeCollection(gameset, [...gameset.cards, card])}
        />
      {:else}
        <p class="empty">{messages.catalog.empty}</p>
      {/each}
      <CollectionEditor onAdd={addCollection} />
    </section>
  {:else}
    <p class="introduction">{messages.import.introduction}</p>
    <section
      class="import-panel"
      class:dragging={draggingFile}
      aria-labelledby="import-title"
      ondragover={(event) => {
        if (event.dataTransfer?.types.includes('Files')) {
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
          draggingFile = true;
        }
      }}
      ondragleave={(event) => {
        if (
          !(event.relatedTarget instanceof Node) ||
          !event.currentTarget.contains(event.relatedTarget)
        )
          draggingFile = false;
      }}
      ondrop={dropFile}
    >
      <h2 id="import-title" tabindex="-1" bind:this={screenHeading}>
        {messages.import.title}
      </h2>
      <div class="import-actions">
        <label class="upload-control">
          <input
            type="file"
            accept=".json,application/json"
            onchange={chooseFile}
          />
          <span>{messages.import.chooseFile}</span>
        </label>
        {#if !loaded}<button
            type="button"
            class="navigation-control"
            onclick={startManual}
          >
            {messages.import.startManual}
          </button>{/if}
        {#if loaded}
          <button
            type="button"
            class="navigation-control"
            disabled={reading}
            onclick={() => showScreen('selection')}
          >
            {messages.import.backToSelection}
          </button>
        {/if}
      </div>
      <p class="step-help import-help">{messages.import.stepHelp}</p>
      <p class="drop-hint">{messages.import.dropHint}</p>
      <div class="import-status" role="status">
        {#if reading}
          <p>{messages.import.reading}</p>
        {:else if loaded?.name}
          <p>{messages.import.opened(loaded.name)}</p>
        {/if}
      </div>
      {#if error}
        <p class="error" role="alert">{error}</p>
      {/if}
    </section>

    <JsonFormat />
  {/if}
</main>

<footer class="container site-footer">
  <span class="footer-brand">© 2026 HitsCraft</span>
  <nav aria-label={messages.information.footerNavigation}>
    <button type="button" onclick={() => showInformation('about')}>
      {messages.information.about}
    </button>
    <button type="button" onclick={() => showInformation('help')}>
      {messages.information.help}
    </button>
    <button type="button" onclick={() => showInformation('collaborators')}>
      {messages.information.collaborators}
    </button>
    <button type="button" onclick={() => showInformation('license')}>
      {messages.information.license}
    </button>
    <a
      href="https://github.com/oriolmarti97/HitsCraft"
      target="_blank"
      rel="noopener noreferrer"
    >
      {messages.information.repository}
    </a>
  </nav>
</footer>

<dialog bind:this={informationDialog} aria-labelledby="information-title">
  <div class="information-header">
    <h2 id="information-title">{messages.information[informationPage]}</h2>
    <form method="dialog">
      <button type="submit">{messages.information.close}</button>
    </form>
  </div>
  {#if informationPage === 'license'}
    <p>{messages.information.licenseNotice}</p>
    <p>{messages.information.licenseSummary}</p>
    <p>
      <a
        href="https://www.gnu.org/licenses/licenses.html#AGPL"
        target="_blank"
        rel="noopener noreferrer"
      >
        {messages.information.licenseFsfLink}
      </a>
    </p>
    <LicenseContent />
  {:else if informationPage === 'about'}
    <p>{messages.information.aboutPurpose}</p>
    <p>{messages.information.aboutFormat}</p>
    <p>{messages.information.aboutQr}</p>
    <p>{messages.information.aboutPrivacy}</p>
  {:else if informationPage === 'help'}
    <Help />
  {:else if informationPage === 'collaborators'}
    <Collaborators people={collaborators} />
  {/if}
</dialog>

<style>
  .container {
    width: min(100% - 2rem, 70rem);
    margin-inline: auto;
  }

  .site-header {
    border-bottom: 1px solid var(--border);
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    min-height: 4.5rem;
    font-family: Georgia, serif;
    font-size: 1.35rem;
    font-weight: 700;
    letter-spacing: -0.02em;
  }

  h1 {
    font: inherit;
  }

  .brand-mark {
    display: block;
    width: 2.25rem;
    height: auto;
  }

  main {
    padding-block: clamp(2rem, 5vw, 3.5rem);
  }

  .site-footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 2rem;
    padding-block: 1.25rem 2rem;
    border-top: 1px solid var(--border);
    color: var(--muted);
  }

  .footer-brand {
    color: var(--accent);
    font-weight: 750;
    letter-spacing: -0.02em;
  }

  .site-footer nav {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0 0.25rem;
  }

  .site-footer a,
  .site-footer button {
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0.5rem 0.75rem;
    border: 0;
    border-radius: var(--radius);
    background: transparent;
    color: var(--muted);
    font: inherit;
    font-size: 0.9rem;
    text-decoration: none;
    cursor: pointer;
  }

  .site-footer a:hover,
  .site-footer button:hover {
    background: var(--surface);
    color: var(--accent);
  }

  dialog {
    width: min(100% - 2rem, 55rem);
    max-height: min(90vh, 60rem);
    padding: 1.5rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: inherit;
  }

  dialog::backdrop {
    background: rgb(0 0 0 / 65%);
  }

  .information-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }

  .information-header h2 {
    margin: 0;
  }

  .information-header button {
    padding: 0.5rem 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-muted);
    color: inherit;
    font: inherit;
    cursor: pointer;
  }

  dialog p + p {
    margin-top: 1rem;
  }

  dialog a {
    color: var(--accent);
  }

  .import-panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.75rem 1.5rem;
    padding: clamp(1rem, 3vw, 1.5rem);
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    border-top: 3px solid var(--accent);
  }

  .introduction {
    margin-bottom: 1.5rem;
    max-width: 55ch;
    color: var(--muted);
    font-family: Georgia, serif;
    font-size: clamp(1.2rem, 2vw, 1.55rem);
    line-height: 1.45;
  }
  .step-help {
    color: var(--muted);
  }
  .import-help {
    grid-column: 1 / -1;
  }
  .preview-panel,
  .settings-panel {
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
  }
  .preview-panel h3 {
    margin: 0;
    font-size: 1.125rem;
  }
  .preview-panel p {
    color: var(--muted);
    margin-block: 0.5rem;
  }
  .preview-panel .error {
    color: var(--danger);
  }
  .preview-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }
  .preview-grid figure {
    margin: 0;
    min-width: 0;
  }
  .preview-grid figcaption {
    margin-bottom: 0.5rem;
    font-weight: 650;
  }
  .preview-grid img {
    display: block;
    width: min(100%, 20rem);
    height: auto;
    aspect-ratio: 1;
    background: white;
  }
  .settings-panel > summary {
    cursor: pointer;
    font-weight: 650;
  }
  .settings-panel > :not(summary) {
    margin-top: 1rem;
  }

  .import-panel.dragging {
    border-color: var(--accent);
    outline: 2px dashed var(--accent);
    outline-offset: 3px;
  }

  .drop-hint {
    grid-column: 1 / -1;
    color: var(--muted);
  }

  h2 {
    font-family: Georgia, serif;
    font-size: clamp(1.5rem, 2.5vw, 2rem);
    font-weight: 400;
    line-height: 1.2;
    letter-spacing: -0.02em;
  }

  .import-status,
  .file-status {
    color: var(--muted);
    overflow-wrap: anywhere;
  }

  .import-actions,
  .selection-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .selection-header {
    justify-content: space-between;
  }

  .navigation-control {
    min-height: 2.75rem;
    padding: 0.625rem 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--accent);
    font: inherit;
    font-weight: 650;
    cursor: pointer;
  }

  .navigation-control:hover:not(:disabled) {
    border-color: var(--accent);
  }

  .navigation-control:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .navigation-control.primary {
    background: var(--accent);
    color: var(--accent-text);
  }

  .upload-control {
    position: relative;
    display: inline-flex;
    align-items: center;
    min-height: 2.75rem;
    padding: 0.625rem 1rem;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--accent-text);
    cursor: pointer;
    font-weight: 700;
  }

  .upload-control:hover {
    background: var(--accent-hover);
  }

  .upload-control:focus-within {
    outline: 2px solid var(--accent);
    outline-offset: 4px;
  }

  .upload-control input {
    position: absolute;
    inset: 0;
    width: 100%;
    opacity: 0;
    cursor: pointer;
  }

  .import-status,
  .error {
    grid-column: 1 / -1;
    overflow-wrap: anywhere;
  }

  .import-status {
    position: absolute;
  }

  .import-status:has(p) {
    position: static;
  }

  .error {
    color: var(--danger);
  }

  .empty {
    color: var(--muted);
  }

  .catalog {
    display: grid;
    gap: 1rem;
  }

  .export-settings {
    display: grid;
    gap: 0.5rem;
    padding: 0;
  }

  .export-settings input,
  .export-settings select {
    width: 100%;
    max-width: 32rem;
    min-width: 0;
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: var(--radius);
    background: var(--surface-muted);
    color: inherit;
    font: inherit;
  }

  .export-settings select {
    appearance: none;
    padding-right: 2rem;
    background-image:
      linear-gradient(45deg, transparent 50%, var(--accent) 50%),
      linear-gradient(135deg, var(--accent) 50%, transparent 50%);
    background-position:
      right 1rem center,
      right 0.7rem center;
    background-size: 0.3rem 0.3rem;
    background-repeat: no-repeat;
  }

  .export-settings p {
    color: var(--muted);
  }

  .summary {
    display: flex;
    flex-wrap: wrap;
    gap: 0.625rem 2rem;
    padding: 1rem 0;
    border-block: 1px solid var(--border);
  }

  .summary dt {
    color: var(--muted);
    font-size: 0.75rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .summary dd {
    font-weight: 650;
  }

  @media (max-width: 37rem) {
    .import-panel {
      grid-template-columns: minmax(0, 1fr);
    }
  }
</style>
