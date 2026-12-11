/**
 * The contact sheet of the reference set: for each image, the brand guide of the intent the
 * model reads in it, the one a visitor would see, for the author to review by eye. A
 * development instrument, never published. The check also generates each image at the sixteen
 * extreme intents; those guard the rules automatically and appear here only when one fails.
 * It shows whatever a brand guide holds today and grows as derivation rules arrive.
 */
import { AXES, markName, POLES, type BrandGuide, type Intent, type Mark, type PaletteProposal } from '../core/brand-guide.ts';
import { OTHER_ROLES } from './contrast-rules.ts';

/** What one intent gave for an image: a brand guide, or the reason there is none. */
export interface ContactSheetEntry {
  intent: Intent;
  /** Whether the intent is the one the model reads in the image, rather than an extreme one. */
  read?: boolean;
  guide?: BrandGuide;
  /** Why generation failed, when it did. */
  failure?: string;
  /** The contrast rules the brand guide breaks. */
  brokenRules: string[];
}

/** One image of the reference set and what each intent gave for it. */
export interface ContactSheetImage {
  /** Address of the image, relative to the contact sheet. */
  address: string;
  file: string;
  /** The difficulty the image stands for in the reference set. */
  covers: string;
  entries: ContactSheetEntry[];
}

/** An intent in words: the pole each axis sits nearest to. */
export function describeIntent(intent: Intent): string {
  return AXES.map((axis) => POLES[axis][intent[axis] < 0.5 ? 0 : 1]).join(', ');
}

/** A read intent in words and numbers: each axis's position, from its first pole to its second. */
function describeReadIntent(intent: Intent): string {
  return AXES.map((axis) => `${POLES[axis][0]}–${POLES[axis][1]} ${intent[axis].toFixed(2)}`).join(', ');
}

const escape = (text: string) =>
  text.replace(/[&<>"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[character]!);

/** A palette proposal as it would be used: body text on the background, the other roles against the role they are paired with. */
function proposalMarkup({ kind, palette }: PaletteProposal, kept: boolean): string {
  const otherRoles = OTHER_ROLES.map((role) => {
    const { colour, pairedWith, contrast } = palette[role];
    return `<span class="role" style="color:${colour};background:${palette[pairedWith].colour}">${role} ${contrast}</span>`;
  }).join('');
  return `<div class="proposal" style="color:${palette.text.colour};background:${palette.background.colour}">
<span>${kind}${kept ? ' (kept)' : ''}, body text ${palette.text.contrast}:1</span>
<span class="roles">${otherRoles}</span>
</div>`;
}

/** A mark candidate at its place in the order of the marks, named by its family and variant, and whether it is proposed or kept. */
function candidateMarkup({ markProposals, logo }: BrandGuide, mark: Mark, rank: number): string {
  const offered = mark === logo.mark ? ', kept' : markProposals.includes(mark) ? ', proposed' : '';
  return `<figure>${mark.svg}<figcaption>${rank + 1}. ${escape(markName(mark))}${offered}</figcaption></figure>`;
}

/** What one intent gave, as the author reviews it: the brand guide drawn small, or why there is none. */
function entryMarkup({ intent, read, guide, failure, brokenRules }: ContactSheetEntry): string {
  const heading = `<h3>${read ? `read by the model: ${escape(describeReadIntent(intent))}` : escape(describeIntent(intent))}</h3>`;
  if (!guide) return `<article class="broken">${heading}<p>Generation failed: ${escape(failure ?? 'unknown reason')}</p></article>`;

  const { background, text } = guide.palette;
  const extracted = guide.extractedColours.map((colour) => `<span class="extracted-colour" style="background:${colour}" title="${colour}"></span>`);
  const sizes = guide.typeScale.sizes.map(({ name, size }) => `<span style="font-size:${size}px">${name} ${size}</span>`);
  const { hierarchy, settings } = guide.typography;
  const families = guide.typography.families.map(
    ({ name, uses }) => `${escape(name)} (${uses.map((use) => `${use} ${settings[use].weight}`).join(', ')})`,
  );
  const steps = guide.spacingScale.map(
    ({ name, size }) => `<span class="step" style="width:${size}px;background:${text.colour}" title="${name} ${size}px"></span>`,
  );
  return `<article${brokenRules.length > 0 ? ' class="broken"' : ''}>
${heading}
${brokenRules.map((rule) => `<p>Broken: ${escape(rule)}</p>`).join('\n')}
<div class="extracted">${extracted.join('')}</div>
${guide.paletteProposals.map((offered) => proposalMarkup(offered, offered.palette === guide.palette)).join('\n')}
<div class="scales" style="color:${text.colour};background:${background.colour}">
<div class="sizes">${sizes.join('')}</div>
<div class="steps">${steps.join('')}<span>spacing ${guide.spacingScale.map(({ size }) => size).join(' ')}</span></div>
<div>${families.join(' + ')}, ${hierarchy}</div>
<div>${escape(guide.logo.brandName)}, repetition ${guide.logo.mark.repetition}</div>
<div class="marks">${guide.markCandidates.map((mark, rank) => candidateMarkup(guide, mark, rank)).join('')}</div>
<div>composition: ${guide.composition.arrangement}, ${guide.composition.rhythm}, image ${guide.composition.image}, ${guide.composition.form}, corners ${guide.composition.cornerRadius}px; frame ${guide.composition.decoration.frame}px, shadow ${guide.composition.decoration.shadow.offset}px blur ${guide.composition.decoration.shadow.blur}px, title ${guide.composition.decoration.titleEmphasis}</div>
<div>type ratio ${guide.typeScale.ratio}, accent share ${Math.round(guide.accentShare * 1000) / 10}%</div>
</div>
</article>`;
}

const STYLE = `
body { margin: 24px; font: 13px/1.4 system-ui, sans-serif; color: #111; background: #fff; }
h1, h2, h3 { font-size: inherit; font-weight: inherit; margin: 0; }
h1 { font-size: 20px; }
section { margin-top: 48px; }
header { display: flex; gap: 16px; align-items: end; margin-bottom: 12px; }
header img { max-width: 200px; max-height: 200px; }
.guides { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 12px; }
article { border: 1px solid #999; padding: 8px; display: grid; gap: 6px; align-content: start; }
article.broken { border: 4px solid #111; }
article p { margin: 0; }
.extracted { display: flex; }
.extracted-colour { flex: 1; height: 16px; }
.proposal { display: grid; gap: 4px; padding: 6px; }
.roles { display: flex; gap: 4px; }
.role { padding: 2px 6px; }
.scales { display: grid; gap: 6px; padding: 6px; }
.sizes { display: flex; flex-wrap: wrap; gap: 8px; align-items: baseline; line-height: 1.1; }
.steps { display: flex; gap: 4px; align-items: center; }
.marks { display: flex; flex-wrap: wrap; gap: 8px; }
.marks figure { margin: 0; display: grid; justify-items: center; width: 64px; font-size: 11px; text-align: center; }
.marks svg { width: 48px; height: 48px; }
.step { height: 12px; }
`;

/** The whole contact sheet, as a standalone HTML document. */
export function contactSheet(images: ContactSheetImage[]): string {
  const guides = images.flatMap(({ entries }) => entries);
  const isBroken = ({ guide, brokenRules }: ContactSheetEntry) => !guide || brokenRules.length > 0;
  const broken = guides.filter(isBroken).length;
  // The extreme intents that fail, at the top: the rules they guard are broken somewhere.
  const brokenExtremes = images.flatMap(({ file, entries }) =>
    entries.filter((entry) => !entry.read && isBroken(entry)).map((entry) => ({ file, entry })),
  );
  const extremes =
    brokenExtremes.length === 0
      ? '<p>Every extreme intent meets the automated threshold.</p>'
      : `<section><h2>Extreme intents that fail</h2>${brokenExtremes
          .map(({ file, entry }) => `<h3>${escape(file)}</h3><div class="guides">${entryMarkup(entry)}</div>`)
          .join('\n')}</section>`;
  const sections = images.map(
    ({ address, file, covers, entries }) => `<section>
<header><img src="${escape(address)}" alt="" loading="lazy"><div><h2>${escape(file)}</h2><div>${escape(covers)}</div></div></header>
<div class="guides">
${entries.filter(({ read }) => read).map(entryMarkup).join('\n')}
</div>
</section>`,
  );
  return `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Reference set: contact sheet</title>
<style>${STYLE}</style>
<h1>Reference set: contact sheet</h1>
<p>${images.length} reference images, each shown at the intent the model reads in it. The automated threshold checked ${guides.length} brand guides, the sixteen extreme intents of each image included, and fails for ${broken} of them; whether each can be published is for the author to judge.</p>
${extremes}
${sections.join('\n')}
</html>
`;
}
