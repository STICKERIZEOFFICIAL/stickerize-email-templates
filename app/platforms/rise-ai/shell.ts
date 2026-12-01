/**
 * The chrome and the blocks every Rise.ai email is built from.
 *
 * Rise's new platform has no Global theme and no stylesheet slot: each email
 * is one self-contained fragment, and every rule has to be an inline style
 * because nothing else survives. That is why the old `global-theme.ts` is
 * gone — there is no longer a field to paste it into.
 *
 * The platform not composing does not mean we cannot. Hand-copying a header
 * and a two-column footer into eight files is how eight files drift, so the
 * chrome lives here once and each template supplies only its sections. What
 * `render()` returns is still the whole fragment, byte for byte what gets
 * pasted into Rise — composition happens here, never at paste time.
 *
 * Styles are written out in full rather than leaning on a reset. With no
 * stylesheet a bare `<p>` keeps the client's default margin, so `margin: 0`
 * is load-bearing, not noise.
 */

const MONO = `font-family: 'Courier New', monospace;`;

/**
 * Merges style fragments, last declaration winning.
 *
 * Inline styles here are a base plus a local override, and stacking the two as
 * text produces `padding: 0; padding: 0 12px` — correct by the cascade, but it
 * leaves two answers in the attribute for an email client's sanitiser to pick
 * between. One declaration per property, always.
 */
function style(...parts: string[]): string {
  const declarations = new Map<string, string>();
  for (const part of parts) {
    for (const declaration of part.split(';')) {
      const at = declaration.indexOf(':');
      if (at === -1) continue;
      const property = declaration.slice(0, at).trim();
      if (property) declarations.set(property, declaration.slice(at + 1).trim());
    }
  }
  return [...declarations].map(([property, value]) => `${property}: ${value};`).join(' ');
}

const RESET = `${MONO} margin: 0; padding: 0;`;

/** 13/13 bold uppercase — the system's heading. */
const HEADING = `${RESET} font-size: 13px; line-height: 13px; font-weight: bold; text-transform: uppercase; color: #000001;`;

/** 13/17 — the system's body copy. */
const BODY = `${RESET} font-size: 13px; line-height: 17px; color: #000001;`;

/** Body copy stepped back, for small print. */
const MUTED = style(BODY, 'color: #999999');

const LINK = style(RESET, 'color: #000001', 'cursor: pointer', 'text-decoration: none');
const LINK_U = style(LINK, 'text-decoration: underline');

/**
 * Gaps, and the one side that owns each.
 *
 * Rise's own brief sets `section { margin: 24px 0 }` as the platform's single
 * rhythm, so sections keep it. Inside a text block the system applies: 24px
 * from a heading to its body, 12px between sibling paragraphs.
 */
const SECTION = style(RESET, 'margin: 24px 0');
const GAP_TO_BODY = 24;
const GAP_BETWEEN = 12;

/** Indentation, so the emitted HTML reads like the file it is pasted into. */
const I = (depth: number) => '\n' + ' '.repeat(depth * 4);

/**
 * A heading with its body copy.
 *
 * The heading is the email's one sentence in bold caps; everything after it is
 * ordinary body copy, the first 24px below the heading and the rest 12px apart.
 */
export function text(heading: string, body: string[] = []): string {
  const paragraphs = body.map(
    (line, index) =>
      `${I(4)}<p style="${style(BODY, `margin-top: ${index === 0 ? GAP_TO_BODY : GAP_BETWEEN}px`)}">` +
      `${I(5)}${line}${I(4)}</p>`,
  );

  return (
    `<section rise-section="text" style="${SECTION}">` +
    `${I(3)}<div rise-element="text" style="${RESET}">` +
    `${I(4)}<p style="${HEADING}">${I(5)}${heading}${I(4)}</p>` +
    paragraphs.join('') +
    `${I(3)}</div>${I(2)}</section>`
  );
}

/** Body copy with no heading over it — a closing note, a personal message. */
export function note(lines: string[], { muted = false } = {}): string {
  const base = muted ? MUTED : BODY;
  const paragraphs = lines.map(
    (line, index) =>
      `${I(4)}<p${muted ? ' class="dm-muted"' : ''} style="${index === 0 ? base : style(base, `margin-top: ${GAP_BETWEEN}px`)}">` +
      `${I(5)}${line}${I(4)}</p>`,
  );

  return (
    `<section rise-section="text" style="${SECTION}">` +
    `${I(3)}<div rise-element="text" style="${RESET}">` +
    paragraphs.join('') +
    `${I(3)}</div>${I(2)}</section>`
  );
}

/**
 * Why the amount in the email and the amount in the wallet can differ.
 *
 * Rise.ai is not multi-currency: it runs in the shop's default currency,
 * euros, so every credit is issued in euros and the figure the email prints
 * is a euro figure. Shopify's multi-currency setup then shows the wallet in
 * the customer's own currency once they log in, already converted. One
 * sentence says so, so a customer paying in dollars or pounds does not read
 * the two numbers as a mistake. Appended to the balance sentence on the
 * cashback, store-credits and refund emails rather than typed into each one.
 */
export const CURRENCY_NOTE =
  "Your credit is stored in euros, but don't worry: once you log in, you'll see it in your local currency.";

/** The line every store-credit email closes on. */
export function smallPrint(): string {
  return note(
    [
      'Credits are shown in euros and converted to your local currency at checkout, so the amount may vary slightly.',
    ],
    { muted: true },
  );
}

const PHOTO = style(
  RESET,
  'display: block',
  'width: 100%',
  'max-width: 344px',
  'height: auto',
  'aspect-ratio: 1 / 1',
  'object-fit: cover',
);

/** One of the two squares in a photo row: the file, and what it shows. */
export type Photo = { src: string; alt: string };

/**
 * The two product squares an email opens on.
 *
 * 49 / 2 / 49, in percentages because there is no stylesheet to stack them on
 * a phone — the columns have to hold their proportions at any width.
 *
 * **Both photos are required, deliberately.** Each email has its own artwork
 * from the design set — `Email_4_Section_3_*` on Store credits,
 * `Photo_*_stickers_product_shot_*` on Refund — and a default here would let
 * one email quietly wear another's, which is exactly what happened when this
 * function hardcoded the refund pair.
 */
export function photos(left: Photo, right: Photo): string {
  const square = ({ src, alt }: Photo) =>
    `${I(4)}<td width="49%" valign="top" style="${RESET}">` +
    `${I(5)}<img rise-element="img" src="${src}" width="344" height="344" border="0" alt="${alt}" style="${PHOTO}">` +
    `${I(4)}</td>`;

  return (
    `<section rise-section="product_image" style="${SECTION}">` +
    `${I(3)}<table width="100%" border="0" cellspacing="0" cellpadding="0" role="presentation" style="${RESET}">` +
    `${I(4)}<tr style="${RESET}">` +
    square(left) +
    `${I(4)}<td width="2%" style="${style(RESET, 'font-size: 0', 'line-height: 0')}">&nbsp;</td>` +
    square(right) +
    `${I(4)}</tr>${I(3)}</table>${I(2)}</section>`
  );
}

const CDN = 'https://cdn.shopify.com/s/files/1/0729/1394/4840/files/';

/** Refund's pair, as the live template has it. */
export const REFUND_PHOTOS: [Photo, Photo] = [
  {
    src: `${CDN}Photo_holographic_stickers_product_shot_left.png?v=1793662793`,
    alt: 'Holographic stickers',
  },
  {
    src: `${CDN}Photo_prism_stickers_product_shot_right_1.png?v=1793662808`,
    alt: 'Prism stickers',
  },
];

/** Store credits' own pair, from the design set. */
export const STORE_CREDITS_PHOTOS: [Photo, Photo] = [
  { src: `${CDN}Email_4_Section_3_1.jpg?v=1775045407`, alt: 'Stickers' },
  { src: `${CDN}Email_4_Section_3_2.jpg?v=1775045405`, alt: 'Stickers' },
];

/** One full-width image — the gift card artwork Rise renders per recipient. */
export function image(src: string, alt: string): string {
  const img = style(RESET, 'display: block', 'width: 100%', 'height: auto');
  return (
    `<section rise-section="product_image" style="${SECTION}">` +
    `${I(3)}<img rise-element="img" src="${src}" width="708" border="0" alt="${alt}" style="${img}">` +
    `${I(2)}</section>`
  );
}

/**
 * The boxed code.
 *
 * Sits 12px from the button under it rather than the full 24px: the code and
 * the button that spends it are one thought, and the section rhythm would
 * otherwise read as two.
 */
export function codeBox(label: string, token: string): string {
  const box = style(RESET, 'border: 1px solid #000001', 'padding: 23px 12px', 'text-align: center');
  return (
    `<section rise-section="credit_code" style="${style(SECTION, `margin-bottom: ${GAP_BETWEEN}px`)}">` +
    `${I(3)}<div rise-element="credit_code" class="dm-border" style="${box}">` +
    `${I(4)}<p style="${style(BODY, 'text-align: center')}">` +
    `${I(5)}${label} ${token}${I(4)}</p>` +
    `${I(3)}</div>${I(2)}</section>`
  );
}

/**
 * The black bar: a text arrow, then the label 12px after it.
 *
 * The arrow is the character, not `ico_arrow.png`: it inherits the link colour,
 * so it survives the inversion clients force in dark mode, and it cannot skew.
 *
 * It used to sit at the far right of the bar. It now leads the label, which is
 * the same change made to every other platform's CTA — the bar's width, height
 * and 12px inset are untouched; the two cells swapped places and swapped which
 * edge each one owns. The 12px gap is the label cell's own padding, so it does
 * not depend on how wide the glyph renders.
 *
 * The arrow sits 23px in from the bar's left edge — the same 23px the label
 * has above and below it — so the glyph is inset by one measure on three
 * sides, the way every other platform's CTA now is.
 *
 * The arrow cell takes 2px less padding above and 2px more below than the
 * label's. A block's baseline sits `(lineHeight - (ascent + descent)) / 2 +
 * ascent` below its content top, and in Courier New the 20px arrow and the
 * 13px label are a constant 2px apart on that figure — so without the offset
 * the arrow hangs 2px low and reads as bottom-aligned. Total height is
 * unchanged, which matters: both cells are `valign="middle"`.
 *
 * This is also where Rise's arrow stopped being the odd one out at 13px: it
 * is 20px here, the size every other platform's CTA has always used.
 */
export function button(label: string, href: string, { tight = false } = {}): string {
  const link = style(
    RESET,
    'font-size: 13px',
    'line-height: 18px',
    'font-weight: 300',
    'color: #fffffe',
    'text-decoration: none',
    'display: block',
  );
  const cell = style(RESET, 'background-color: #000001');

  return (
    `<section rise-section="button" style="${tight ? style(SECTION, `margin-top: ${GAP_BETWEEN}px`) : SECTION}">` +
    `${I(3)}<div rise-element="button-placeholder" style="${RESET}">` +
    `${I(4)}<table class="dm-btn-table" width="100%" border="0" cellspacing="0" cellpadding="0" role="presentation" bgcolor="#000001" style="${cell}">` +
    `${I(5)}<tr style="${RESET}">` +
    `${I(6)}<td align="left" valign="middle" style="${style(cell, 'padding: 21px 0 25px 23px')}">` +
    `${I(7)}<a class="dm-btn" href="${href}" target="_blank" style="${style(link, 'font-size: 20px', 'line-height: 18px', 'font-weight: 400', 'text-align: left')}">&rarr;</a>` +
    `${I(6)}</td>` +
    `${I(6)}<td align="left" valign="middle" width="100%" style="${style(cell, 'padding: 23px 12px 23px 12px')}">` +
    `${I(7)}<a rise-element="button" class="dm-btn" href="${href}" target="_blank" style="${style(link, 'text-transform: uppercase')}">${label}</a>` +
    `${I(6)}</td>` +
    `${I(5)}</tr>${I(4)}</table>${I(3)}</div>${I(2)}</section>`
  );
}

/**
 * The expiry line, present only when Rise has a date.
 *
 * Not used by any template at the moment — the expiry section was taken out
 * of every Rise.ai email (not needed for now). Kept so it is one line to put
 * back; `tokens.ts` still carries the fixture dates for the preview.
 *
 * `{{#name}} … {{/name}}` is the new platform's section syntax — the old one
 * wrote the same thing in triple braces.
 */
export function expiration(token: string): string {
  return (
    `<div rise-section="expiration_date" style="${RESET}">` +
    `${I(3)}{{#${token}}}` +
    `${I(3)}<section style="${SECTION}">` +
    `${I(4)}<div rise-element="expiration_date" style="${RESET}">` +
    `${I(5)}<p style="${style(BODY, 'text-align: center')}">` +
    `${I(6)}Expires on {{${token}}}${I(5)}</p>` +
    `${I(4)}</div>${I(3)}</section>` +
    `${I(3)}{{/${token}}}${I(2)}</div>`
  );
}

/**
 * Everything an inbox needs to not show: `display: none`, then the belt and
 * braces every client that ignores `display: none` on a div responds to.
 * Written in full, inline, because this platform has no stylesheet to put a
 * class behind — the same block Stamped's coupon carries.
 */
const HIDDEN = `display: none; font-size: 1px; line-height: 1px; color: #ffffff; max-height: 0; max-width: 0; opacity: 0; overflow: hidden; mso-hide: all;`;

/**
 * The inbox preview line, and the padding that stops a client reading past
 * it. Same mechanism as the Klaviyo emails and Stamped's coupon.
 *
 * A client builds its snippet from the first text it finds, so an email with
 * no preheader opens in the inbox on whatever its body happens to begin with —
 * for these templates the heading, run straight into the first paragraph. The
 * second div is a run of zero-width non-joiners and non-breaking spaces, which
 * a client counts as content but renders as nothing, so the snippet ends where
 * the preheader ends instead of continuing into the body.
 *
 * With `text` empty, only the padding ships, and the inbox shows the subject
 * alone. That is the deliberate state today: Rise's own preview-text field did
 * not make it to Gmail, and until the copy is decided a blank line beats a
 * scraped one. Pass copy here the day it is decided — and mirror it in
 * `app/platforms/registry.ts`, which is what the preview page displays.
 *
 * The padding is 100 pairs, about 200 characters. Gmail shows roughly 100 of
 * text in a snippet, Apple Mail up to two lines; the Klaviyo emails carry a
 * far longer run, but past the longest snippet more characters change nothing
 * except the weight of the HTML Rise has to store.
 */
export function preheader(text = ''): string {
  const padding = '&zwnj;&nbsp;'.repeat(100);
  return (
    `<!-- Preview Text -->` +
    (text ? `${I(1)}<div style="${HIDDEN}">${I(2)}${text}${I(1)}</div>` : '') +
    `${I(1)}<div style="${HIDDEN}">${I(2)}${padding}${I(1)}</div>` +
    `${I(1)}<!-- END Preview Text -->`
  );
}

/**
 * Header, footer and the table they hang on.
 *
 * The preheader comes first, before anything a client could read as the
 * opening line. It ships blank unless a template passes `previewText` — see
 * `preheader()` for why.
 *
 * The header rule sits on an inner cell, not on the padded header itself: a
 * cell's border spans its own padding, so a border out there runs the full
 * width of the column instead of lining up with the 12px inset every other
 * divider keeps.
 */
export function riseEmail(sections: string[], { previewText = '' } = {}): string {
  const column = style(RESET, 'font-size: 0pt', 'line-height: 0pt', 'font-weight: normal');

  return /*html*/ `<div style="${style(RESET, 'box-sizing: border-box', 'color-scheme: light dark', 'supported-color-schemes: light dark')}">
    ${preheader(previewText)}
    <table class="main" rise-template="main" align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="${style(RESET, 'background-color: #fbf9f6', 'padding: 12px 0')}">
        <tbody style="${RESET}">
            <tr style="${RESET}">
                <td align="center" valign="top" style="${RESET}">
                    <table rise-template="container" class="container" align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="${style(RESET, 'max-width: 732px !important')}">
                        <thead style="${RESET}">
                            <tr style="${RESET}">
                                <th class="header" rise-template="header" style="${style(RESET, 'padding: 0 12px')}">
                                    <table width="100%" border="0" cellpadding="0" cellspacing="0" role="presentation" style="${RESET}">
                                        <tr style="${RESET}">
                                            <td class="header-inner" style="${style(RESET, 'border-bottom: 1px solid #000001', 'padding-bottom: 12px')}">
                                                <a rise-template="logo-link" href="{{shop_url}}" style="${style(LINK, 'display: block', 'text-align: left')}">
                                                    <img rise-template="logo" class="dm-invert" src="https://cdn.shopify.com/s/files/1/0729/1394/4840/files/Frame_Logo_-_Stickerize_Emails.png?v=1765294871" width="168" height="26" border="0" alt="{{business_name}}" style="${style(RESET, 'display: block', 'max-width: 100%')}">
                                                </a>
                                            </td>
                                        </tr>
                                    </table>
                                </th>
                            </tr>
                        </thead>
                        <tbody style="${RESET}">
                            <tr style="${RESET}">
                                <td class="body" rise-template="body" style="${style(RESET, 'padding: 0 12px')}">
                                    <div id="RiseSections" style="${RESET}">
                                        ${sections.join('\n\n                                        ')}
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                        <tfoot style="${RESET}">
                            <tr style="${RESET}">
                                <td class="footer" rise-template="footer" style="${style(RESET, 'padding: 0 12px 22px', 'text-align: center')}">
                                    <table width="100%" border="0" cellspacing="0" cellpadding="0" style="${RESET}">
                                        <tr style="${RESET}">
                                            <th class="column-top" width="266" style="${style(column, 'vertical-align: top')}">
                                                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="${RESET}">
                                                    <tr style="${RESET}">
                                                        <td style="${style(BODY, 'padding-bottom: 24px', 'text-align: left')}">
                                                            Tomtebogatan 34, Stockholm, Sweden
                                                        </td>
                                                    </tr>
                                                    <tr style="${RESET}">
                                                        <td style="${style(BODY, 'text-align: left')}">
                                                            For information about how we process data and monitor communications please see our <a href="https://stickerize.com/pages/privacy-policy" rel="noopener" target="_blank" class="link" style="${LINK}"><span class="link" style="${LINK}">Privacy Policy</span></a> and <a href="https://stickerize.com/pages/terms-of-service" rel="noopener" target="_blank" class="link" style="${LINK}"><span class="link" style="${LINK}">Terms &amp; Conditions</span></a>
                                                        </td>
                                                    </tr>
                                                </table>
                                            </th>
                                            <th class="column" width="40" style="${column}">&nbsp;</th>
                                            <th class="column-top" width="394" style="${style(column, 'vertical-align: top')}">
                                                <table width="100%" border="0" cellspacing="0" cellpadding="0" style="${RESET}">
                                                    <tr style="${RESET}">
                                                        <td style="${style(BODY, 'text-align: left')}">
                                                            <a href="mailto:help@stickerize.com" target="_blank" class="link-u" style="${LINK_U}"><span class="link-u" style="${LINK_U}">HELP@STICKERIZE.COM</span></a><br style="${RESET}">
                                                            <a href="{{unsubscribe_url}}" target="_blank" class="link-u" style="${LINK_U}"><span class="link-u" style="${LINK_U}">UNSUBSCRIBE</span></a>
                                                        </td>
                                                    </tr>
                                                </table>
                                            </th>
                                        </tr>
                                    </table>
                                    <div class="fluid-img" style="${style(RESET, 'padding-top: 24px')}">
                                        <a href="{{shop_url}}" style="${LINK}">
                                            <img class="dm-invert" src="https://cdn.shopify.com/s/files/1/0729/1394/4840/files/logo_footer.png?v=1734345195" width="700" height="110" border="0" alt="" style="${style(RESET, 'display: block', 'width: 100%', 'max-width: 700px', 'height: auto')}">
                                        </a>
                                    </div>
                                </td>
                            </tr>
                        </tfoot>
                    </table>
                </td>
            </tr>
        </tbody>
    </table>
</div>`;
}
