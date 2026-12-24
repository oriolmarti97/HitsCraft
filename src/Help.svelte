<script lang="ts">
  import { messages } from './locales/en';
</script>

<section aria-labelledby="help-json">
  <h3 id="help-json">{messages.help.jsonTitle}</h3>
  <ol>
    <li>
      {messages.help.jsonDownload}
      <a
        href="https://hitster.jumboplay.com/hitster-assets/gameset_database.json"
        target="_blank"
        rel="noopener noreferrer"
      >
        {messages.help.jsonDownloadLink}
      </a>
    </li>
    <li>
      {messages.help.jsonPrepare}
      <a
        href="https://github.com/oriolmarti97/HitsCraftJSON"
        target="_blank"
        rel="noopener noreferrer"
      >
        {messages.help.jsonProjectLink}
      </a>
    </li>
  </ol>
  <p>{messages.help.jsonAlternative}</p>
</section>

<section aria-labelledby="help-qr">
  <h3 id="help-qr">{messages.help.qrTitle}</h3>
  <p>{messages.help.qrIntro}</p>
  <p>
    <code>
      https://www.hitstergame.com/&#123;locale&#125;/&#123;collection&#125;/&#123;cardnum&#125;
    </code>
  </p>
  <p>{messages.help.qrDetails}</p>
</section>

<section aria-labelledby="help-templates">
  <h3 id="help-templates">{messages.help.templatesTitle}</h3>
  <p>{messages.help.templatesIntro}</p>
  <ol>
    <li>{messages.help.templatesSelect}</li>
    <li>{messages.help.templatesEdit}</li>
    <li>{messages.help.templatesReset}</li>
  </ol>
  <p>{messages.help.templatesPersistence}</p>
</section>

<section aria-labelledby="help-contribute">
  <h3 id="help-contribute">{messages.help.contributeTitle}</h3>
  <p>{messages.help.contributeIntro}</p>
  <p>
    <a
      href="https://github.com/oriolmarti97/HitsCraft"
      target="_blank"
      rel="noopener noreferrer"
    >
      {messages.help.repository}
    </a>
  </p>
</section>

<style>
  section + section {
    margin-top: 1.75rem;
    padding-top: 1.25rem;
    border-top: 1px solid var(--border);
  }
  h3 {
    margin: 0 0 0.75rem;
  }
  p + p {
    margin-top: 0.75rem;
  }
  code {
    overflow-wrap: anywhere;
    color: var(--accent);
    font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
    font-size: 0.9em;
  }
  ol {
    padding-left: 1.5rem;
  }
  li + li {
    margin-top: 0.5rem;
  }
  li {
    padding-left: 0.25rem;
  }
  ol {
    line-height: 1.65;
  }
  a {
    color: var(--accent);
  }
</style>
