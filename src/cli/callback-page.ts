/**
 * The two pages a browser reaches on its way through an authorization.
 *
 * `approvalPage` is the consent screen a remote MCP client stops at;
 * `completionPage` is where a provider connect flow lands. For a few seconds
 * each of them is the whole product, so both are the product's own page: the
 * dashed card, the Lora heading, and the shared one-row footer that the Lanes
 * API serves after a workspace invite or an email verification.
 *
 * Everything visual now comes from `brand.ts`. Two decisions this file used to
 * record have been settled the other way by the design system, and are worth
 * naming because both look like regressions otherwise:
 *
 * - **The canvas is painted.** This used to be transparent under
 *   `color-scheme: light dark`, so the browser supplied its own — a fix for a
 *   hardcoded `#0d1117` that read as a black rectangle on a light machine. The
 *   system names a background per mode, so the fix is now to paint the right
 *   one. `color-scheme` stays, for form controls and scrollbars.
 * - **The success mark carries the accent.** It is lucide's `check` at
 *   `--accent-brand`, which matches the tick the Lanes app puts against a
 *   connected integration. This went the long way round: the mark was `#059669`,
 *   was changed to gold because the design system allowed one accent and gold
 *   was it, and is emerald again now that emerald is that one accent. The rule
 *   never moved, only the colour it points at.
 *
 * What has not changed is that colour is reserved for status and spent nowhere
 * else — not on emphasis, and not on the heading.
 */

import { escapeHtml, FONTS, FOOTER, pageCsp, PAGE_HEADERS, TOKENS } from './brand.ts';

export interface CallbackPage {
  /** The focal line, set in Lora: what happened, and to what. */
  readonly heading: string;
  /**
   * The tab's title, when the heading does not lead with the outcome:
   * "Connected" for a heading of "Google Drive connected".
   */
  readonly title?: string;
  /** What the reader should do next. */
  readonly detail: string;
  readonly ok: boolean;
}

/**
 * The card, centred. Everything else is `brand.ts`.
 *
 * Every Lanes sign-in page reads the same way down the card: a mark, a heading,
 * a line of what to do next, and the shared footer underneath. There used to be
 * a small "Lanes" or "Connected" line between the mark and the heading; the
 * heading now carries the whole outcome on its own. The API, desktop app and
 * web cards have the same anatomy.
 *
 * The card has a 360px floor and centres what it holds. Three short lines in a
 * 460px card came out about 220px tall, a 2:1 strip that read as off balance;
 * the floor makes every page here roughly 5:4, and a success the same size as
 * the failure it replaces.
 */
const STYLE = `
body { display: flex; align-items: center; justify-content: center;
       min-height: 100vh; padding: 24px; }
.wrap { width: 100%; max-width: 460px; text-align: center; }
.card { padding: 48px 36px; min-height: 360px;
        display: flex; flex-direction: column; justify-content: center; }
h1 { margin: 0 0 18px; text-wrap: balance; }
.detail { margin: 0; font-size: 15px; line-height: 1.6; color: var(--muted-foreground); text-wrap: balance; }
.detail + .detail { margin-top: 12px; }
.icon { display: block; margin: 0 auto 18px; color: var(--accent-brand); }
.icon.alert { color: var(--destructive); }
`.trim();

/**
 * The success mark, above the heading.
 *
 * lucide's `check`, in `--accent-brand` - which is what "accent for positive"
 * means when the positive thing is a connection that now works. It carries no
 * colour of its own; `.icon` sets it, so it follows the token if the token moves.
 *
 * `aria-hidden` because the word underneath is the announcement; a screen reader
 * hearing "Connected" does not also need to hear about a tick.
 */
const ICON =
  '<svg class="icon" xmlns="http://www.w3.org/2000/svg" width="28" height="28" ' +
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M20 6 9 17l-5-5"/></svg>';

/**
 * The failure mark, in the same place.
 *
 * lucide's `circle-alert`, in `--destructive`. The colour sits on the mark and
 * not on the heading, the way the check carries a success, so the heading reads
 * in the text colour either way and a glance at the mark says which page this
 * is. The web app's claim and consent screens use the same glyph.
 */
const ALERT =
  '<svg class="icon alert" xmlns="http://www.w3.org/2000/svg" width="28" height="28" ' +
  'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
  'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/>' +
  '<line x1="12" x2="12.01" y1="16" y2="16"/></svg>';

/**
 * Something went wrong, said to the person it went wrong for.
 *
 * This replaces the consent form (ADR-062), and the two are worth contrasting.
 * The form asked a browser on loopback for the endpoint token — the one
 * credential that opened everything — which made it the most valuable thing a
 * hostile local page could reach. Identity now comes from lanes.sh, so the only
 * page this endpoint renders is one that *tells* rather than asks.
 *
 * Rendered as a page rather than returned as text because of who reads it. The
 * important message here is "you signed in, and no profile on this endpoint
 * lists you" — which arrives at a browser, at the end of a sign-in, addressed
 * to somebody who needs to know what to ask their operator for.
 */
export function noticePage(message: string, status: number): Response {
  // Deliberately whole-text-escaped and then split on blank lines: these
  // messages carry a subject and sometimes a command, and neither is markup.
  const body =
    `${ALERT}\n<h1>Not authorised</h1>` +
    message
      .split('\n\n')
      .map((paragraph) => `<p class="detail">${escapeHtml(paragraph)}</p>`)
      .join('\n');

  return shell(body, 'Not authorised', status, ' err');
}

/**
 * One document, both pages.
 *
 * No script hook any more, and no `form-action` parameter. Both existed for the
 * consent form: it ran an inline listener to disable its own button, and it had
 * to name in its policy the client origin its approval redirected to. Identity
 * moved to lanes.sh (ADR-062) and the form went with it, so the policy narrows
 * back to what it was before — which is the rare direction for a CSP to move
 * and worth saying out loud.
 */
function shell(inner: string, title: string, status: number, cardClass = ''): Response {
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${FONTS}
<title>${escapeHtml(title)}</title>
<style>
${TOKENS}
${STYLE}
${FORM_STYLE}
</style>
</head>
<body>
<div class="wrap">
<div class="card surface${cardClass}">
${inner}
</div>
${FOOTER}
</div>
</body>
</html>`,
    {
      status,
      headers: { ...PAGE_HEADERS, 'content-security-policy': pageCsp({}) },
    },
  );
}

/**
 * What is left of the form styles.
 *
 * `.small` alone: the consent form's field, button and spinner went with the
 * form (ADR-062). Kept as its own constant rather than folded into `STYLE`
 * because the completion page still uses it for the line under the card.
 */
const FORM_STYLE = `
.small { margin-top: 16px; font-size: 12px; color: var(--muted-foreground); opacity: 0.8; }
.small code { font-size: 12px; }
`.trim();

export function completionPage(page: CallbackPage): Response {
  const { heading, detail, ok } = page;

  // The tab strip truncates to a few characters, and the word that has to
  // survive that is the outcome — not the name of what was connected.
  const title = page.title ?? heading;

  const body =
    `${ok ? ICON : ALERT}\n` +
    `<h1>${escapeHtml(heading)}</h1>` +
    `<p class="detail">${escapeHtml(detail)}</p>`;

  // Through the same shell as the consent screen, rather than a second copy of
  // the document. They were already meant to be one page; only the error class
  // on the card differs.
  return shell(body, title, ok ? 200 : 400, ok ? '' : ' err');
}
