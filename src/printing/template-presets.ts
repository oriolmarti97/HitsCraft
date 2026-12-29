import type { CardTemplates } from './svg-templates';

const cardTextStyle = `  <style>
    .card-text {
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
      overflow: hidden;
      overflow-wrap: anywhere;
      font-weight: 600;
      line-height: 1.2;
    }
  </style>`;

export interface TemplatePreset {
  readonly id: 'plum-teal' | 'midnight-gold';
  readonly templates: CardTemplates;
}

export const templatePresets: readonly [TemplatePreset, ...TemplatePreset[]] = [
  {
    id: 'plum-teal',
    templates: {
      information: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
${cardTextStyle}
  <defs>
    <linearGradient id="information-background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl({{= (year * 17 + cardNumber % 31 / 4) % 360}}, 44%, 18%)" />
      <stop offset="1" stop-color="hsl({{= (year * 17 + cardNumber % 31 / 4 + 18) % 360}}, 44%, 20%)" />
    </linearGradient>
  </defs>
  <rect width="60" height="60" fill="url(#information-background)" />
  <circle cx="60" cy="0" r="26" fill="#ffb5ce" opacity="0.08" />
  <circle cx="0" cy="60" r="22" fill="#d5b6ff" opacity="0.08" />
  <line x1="5" y1="15" x2="55" y2="15" stroke="#f1c3e3" stroke-opacity="0.4" stroke-width="0.2" />
  <g font-family="system-ui, sans-serif" text-anchor="middle">
    <foreignObject x="3" y="2" width="54" height="12"><div xmlns="http://www.w3.org/1999/xhtml" class="card-text" style="font-size: 3.1px; color: #f7ddf0">{{author}}</div></foreignObject>
    <text x="30" y="33" font-size="14" font-weight="800" letter-spacing="-0.7" fill="#fff4df">{{year}}</text>
    <foreignObject x="4" y="38" width="52" height="11"><div xmlns="http://www.w3.org/1999/xhtml" class="card-text" style="font-size: 3.3px; color: #fff5fc">{{song}}</div></foreignObject>
    <text x="5" y="55" font-size="2.5" font-weight="600" text-anchor="start" fill="#edcce4">{{gameName}}</text>
    <text x="55" y="52" font-size="2" text-anchor="end" fill="#edcce4">{{collectionName}}</text>
    <text x="55" y="55" font-size="2" text-anchor="end" fill="#edcce4">{{cardNumber}}</text>
  </g>
</svg>`,
      qr: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
  <defs>
    <linearGradient id="qr-background" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#102a38" />
      <stop offset="1" stop-color="#17635b" />
    </linearGradient>
  </defs>
  <rect width="60" height="60" fill="url(#qr-background)" />
  <circle cx="0" cy="0" r="25" fill="#75e4c4" opacity="0.08" />
  <circle cx="60" cy="60" r="25" fill="#75e4c4" opacity="0.08" />
  <rect x="13" y="13" width="34" height="34" rx="1" fill="white" />
  <svg x="14" y="14" width="32" height="32" viewBox="0 0 1 1">
    {{qr}}
  </svg>
  <text x="5" y="55" font-family="system-ui, sans-serif" font-size="2.5" font-weight="600" fill="#edcce4">{{gameName}}</text>
</svg>`,
    },
  },
  {
    id: 'midnight-gold',
    templates: {
      information: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
${cardTextStyle}
  <rect width="60" height="60" fill="hsl({{= (year * 17 + cardNumber % 31) % 360}}, 44%, 18%)" />
  <rect x="3" y="3" width="54" height="54" rx="2" fill="none" stroke="#e9c779" stroke-width="0.3" />
  <line x1="22" y1="16" x2="38" y2="16" stroke="#e9c779" stroke-width="0.5" />
  <g font-family="system-ui, sans-serif" text-anchor="middle">
    <foreignObject x="4" y="3" width="52" height="12"><div xmlns="http://www.w3.org/1999/xhtml" class="card-text" style="font-size: 3.1px; color: #f4ead5">{{author}}</div></foreignObject>
    <text x="30" y="34" font-size="14" font-weight="800" letter-spacing="-0.7" fill="#e9c779">{{year}}</text>
    <foreignObject x="4" y="38" width="52" height="11"><div xmlns="http://www.w3.org/1999/xhtml" class="card-text" style="font-size: 3.3px; color: #f4ead5">{{song}}</div></foreignObject>
    <text x="5" y="54" font-size="2.5" font-weight="600" text-anchor="start" fill="#e9c779">{{gameName}}</text>
    <text x="55" y="51" font-size="2" text-anchor="end" fill="#e9c779">{{collectionName}}</text>
    <text x="55" y="54" font-size="2" text-anchor="end" fill="#e9c779">{{cardNumber}}</text>
  </g>
</svg>`,
      qr: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
  <rect width="60" height="60" fill="#e9c779" />
  <rect x="3" y="3" width="54" height="54" rx="2" fill="none" stroke="#142338" stroke-width="0.3" />
  <rect x="10" y="10" width="40" height="40" rx="2" fill="#142338" />
  <rect x="13" y="13" width="34" height="34" rx="1" fill="white" />
  <svg x="14" y="14" width="32" height="32" viewBox="0 0 1 1">
    {{qr}}
  </svg>
  <text x="5" y="54" font-family="system-ui, sans-serif" font-size="2.5" font-weight="600" fill="#142338">{{gameName}}</text>
</svg>`,
    },
  },
];

export const [defaultTemplatePreset] = templatePresets;
