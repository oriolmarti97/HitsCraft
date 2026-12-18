import {
  cardTextStyle,
  defaultTemplates,
  type CardTemplates,
} from './svg-templates';

export interface TemplatePreset {
  readonly id: 'plum-teal' | 'midnight-gold';
  readonly templates: CardTemplates;
}

export const defaultTemplatePreset: TemplatePreset = {
  id: 'plum-teal',
  templates: defaultTemplates,
};

export const templatePresets: readonly TemplatePreset[] = [
  defaultTemplatePreset,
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
    <text x="5" y="54" font-size="2" text-anchor="start" fill="#e9c779">{{gameName}}</text>
  </g>
</svg>`,
      qr: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60">
  <rect width="60" height="60" fill="#e9c779" />
  <rect x="3" y="3" width="54" height="54" rx="2" fill="none" stroke="#142338" stroke-width="0.3" />
  <rect x="10" y="10" width="40" height="40" rx="2" fill="#142338" />
  <rect x="12" y="12" width="36" height="36" rx="1" fill="white" />
  <svg x="14" y="14" width="32" height="32" viewBox="0 0 1 1">
    {{qr}}
  </svg>
</svg>`,
    },
  },
];
