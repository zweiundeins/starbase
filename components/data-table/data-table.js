// Generated from data-table.ts by `go tool task ts`: edit the TypeScript, not this file.
import { rocket, startPeeking, stopPeeking } from 'datastar';
// Host getters must not subscribe callers (e.g. data-bind's sync effect).
const peek = (fn) => {
    startPeeking();
    try {
        return fn();
    }
    finally {
        stopPeeking();
    }
};
// One ElementInternals per element: attachInternals() works once, and setup
// runs again when the element is re-attached. Its custom states
// (:state(pending)) are styleable from the page and morph-proof.
const internals = new WeakMap();
const internalsOf = (host) => internals.get(host) ?? internals.set(host, host.attachInternals()).get(host);
// Pixel corners: notches every corner by p (3px times --sb-notch; at 0 the
// border-radius takes over).
const notch = (p) => `var(--_nc, polygon(${p} 0, calc(100% - ${p}) 0, calc(100% - ${p}) ${p}, 100% ${p}, 100% calc(100% - ${p}), calc(100% - ${p}) calc(100% - ${p}), calc(100% - ${p}) 100%, ${p} 100%, ${p} calc(100% - ${p}), 0 calc(100% - ${p}), 0 ${p}, ${p} ${p}))`;
// The page's language (closest() stops at a shadow root), for numbers and the
// sort order: its formatter and collator, made once per language. An invalid
// tag (en_US, a typo) would make Intl throw.
const locale = (tag) => { try {
    return Intl.getCanonicalLocales(tag?.replace(/_/g, '-') || [])[0];
}
catch { } };
const intls = new Map();
const intl = (host) => {
    const l = locale(host.closest('[lang]')?.lang || document.documentElement.lang);
    return intls.get(l) ?? intls.set(l, [new Intl.NumberFormat(l), new Intl.Collator(l, { numeric: true })]).get(l);
};
// Cells: numbers in the reader's format (4,242.5), isolated so a minus sign
// stays in front in right-to-left text; the rest as text.
const text = (v, nf) => (typeof v === 'number' ? '⁨' + nf.format(v) + '⁩' : String(v ?? ''));
const isCell = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const raw = (v) => (isCell(v) ? v.value : v);
// A list's items, nested arrays flattened once (deeper ones show as text); null for one value.
const listOf = (v) => {
    const l = Array.isArray(v) ? v : isCell(v) && Array.isArray(v.items) ? v.items : null;
    return l && l.flat();
};
const tones = new Set(['info', 'success', 'warning', 'danger', 'neutral']);
// Only http, https and mailto links: javascript:, data: and the rest stay text.
const link = (href) => {
    try {
        const u = new URL(String(href), document.baseURI);
        return ['http:', 'https:', 'mailto:'].includes(u.protocol) && u.href;
    }
    catch {
        return false;
    }
};
const rich = (v, nf) => {
    if (!isCell(v))
        return { t: text(v, nf), s: '', h: false, n: false, hu: '', sy: '', sl: '', ti: '' };
    const n = tones.has(v.tone) ? String(v.tone) : false;
    const sy = typeof v.symbol === 'string' && /^[\w-]+$/.test(v.symbol) ? v.symbol : '';
    return {
        t: v.text != null ? String(v.text) : text(v.value, nf),
        s: v.suffix != null ? String(v.suffix) : '',
        h: v.href ? link(v.href) : false,
        n,
        hu: !n && typeof v.hue === 'number' && Number.isFinite(v.hue) ? String(((Math.round(v.hue) % 360) + 360) % 360) : '',
        sy,
        // The space keeps the label apart from the text in an accessible name.
        sl: sy && v.symbolLabel != null && v.symbolLabel !== '' ? String(v.symbolLabel) + ' ' : '',
        ti: v.title != null ? String(v.title) : '',
    };
};
// A cell's items as rich() shows each: one for a single value.
const richItems = (v, nf) => (listOf(v) ?? [v]).map((x) => rich(x, nf));
// Local sorting: numbers by value, the rest as text in the reader's order
// (numeric: "Io 2" before "Io 10"); missing values last in both directions.
const missing = (v) => v == null || v === '';
const keyOf = (v) => (isCell(v) ? (v.value ?? v.text) : v);
// A list sorts by its value, else by its first item; an empty one is missing.
const sortKey = (v) => {
    const l = listOf(v);
    return l ? ((isCell(v) ? v.value : null) ?? keyOf(l[0])) : keyOf(v);
};
const keys = (v) => (Array.isArray(v) ? v.map(String) : []);
const compare = ({ key, dir }, collator) => ([a], [b]) => {
    const x = sortKey(a?.[key]), y = sortKey(b?.[key]);
    if (missing(x) || missing(y))
        return Number(missing(x)) - Number(missing(y));
    return (dir === 'desc' ? -1 : 1) * (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)));
};
// Widths: {key: px}, whole positive px only.
const sizes = (v) => {
    const o = {};
    if (v && typeof v === 'object' && !Array.isArray(v))
        for (const [k, x] of Object.entries(v)) {
            const n = typeof x === 'number' ? x : parseFloat(String(x));
            if (Number.isFinite(n) && n > 0)
                o[k] = Math.round(n);
        }
    return o;
};
const px = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : undefined);
const widest = 2000;
const fontOf = (s) => `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
const pads = (s) => parseFloat(s.paddingInlineStart) + parseFloat(s.paddingInlineEnd);
let ink = null;
const textWidth = (t, font) => {
    ink ??= document.createElement('canvas').getContext('2d');
    if (!ink)
        return 0;
    ink.font = font;
    return ink.measureText(t.replace(/[\u2068\u2069]/g, '')).width;
};
const align = (a) => (a === 'end' || a === 'right' ? 'end' : a === 'center' ? 'center' : 'start');
const anchors = CSS.supports('anchor-name: --a');
// A control in the toolbar slot counts while it shows: not hidden, nor display: none (data-show).
const visible = (slot) => !!slot?.assignedElements().some((e) => !e.hidden && e.style.display !== 'none');
// The windowing is sb-virtual-scroll's: the rows are its children, the header
// row sits in its header slot, and its role="grid" makes it the grid. Every
// row is a grid of the same tracks, at least as wide as their minimums, so the
// columns line up and a wide table scrolls sideways.
const styles = /* css */ `
:host {
	--_shadow: var(--sb-shadow-overlay, 0 12px 24px rgb(0 0 0 / 0.55));
	--_bg: var(--sb-surface-card, #141D32);
	--_head: var(--sb-surface-raised, #10182B);
	--_border: var(--sb-border, #283552);
	--_line: var(--sb-border-subtle, #1B2640);
	--_text: var(--sb-text-1, #F3F4FA);
	--_label: var(--sb-text-2, #AEBBDD);
	--_hover: var(--sb-surface-hover, #1A2540);
	--_sel: var(--sb-brand-subtle, rgb(140 107 255 / 0.14));
	--_brand: var(--sb-brand, #8C6BFF);
	--_focus: var(--sb-brand-light, #B09AFF);
	--_muted: var(--sb-text-muted, #7785A8);
	--_peek: color-mix(in oklab, var(--_text) 25%, transparent);
	--_radius: var(--sb-radius, 8px);
	--_notch: var(--sb-notch, 1);
	--_n: calc(3px * var(--_notch));
	display: flex;
	flex-direction: column;
	inline-size: 100%;
	max-block-size: 24rem;
	color: var(--_text);
	font-size: 0.875rem;
}
:host([hidden]) { display: none; }
/* At --sb-notch: 0 nothing is clipped, so a page's shadow or outline on a part shows. */
:host { --_nc: initial; }
@container style(--sb-notch: 0) { * { --_nc: none; } }
.toolbar {
	flex: none;
	display: flex;
	flex-wrap: wrap;
	align-items: center;
	justify-content: flex-end;
	gap: 0.5rem;
	margin-block-end: 0.5rem;
}
/* Buttons the page puts in the toolbar look like the Columns button, unless
   the page styles them. */
.columns, ::slotted(button) {
	all: unset;
	box-sizing: border-box;
	display: inline-flex;
	align-items: center;
	block-size: 2rem;
	padding-inline: 0.75rem;
	border: 1px solid var(--_border);
	background: var(--_head);
	color: var(--_label);
	font-weight: 600;
	cursor: pointer;
	clip-path: ${notch('calc(2px * var(--_notch))')};
	border-radius: calc(var(--_radius) * (1 - var(--_notch)));
}
.columns { anchor-name: --sb-columns; }
.columns:hover, .columns[aria-expanded="true"], ::slotted(button:hover) { color: var(--_text); background: var(--_hover); }
::slotted(button:disabled) { opacity: 0.5; cursor: default; }
::slotted([hidden]) { display: none; }
.menu, .more {
	margin: 0;
	padding: 0;
	border: 0;
	background: none;
	color: var(--_text);
	overflow: visible;
	filter: drop-shadow(var(--_shadow));
}
/* The focused cell's whole text, wrapped: a copy, so pointers go through it. */
.more { pointer-events: none; }
.more .panel { display: block; box-sizing: border-box; min-inline-size: 0; max-inline-size: min(40ch, var(--_w)); max-block-size: none; padding-inline: 0.75rem; line-height: 1.4; overflow-wrap: anywhere; }
@supports (anchor-name: --a) {
	.row .cell:focus { anchor-name: --sb-peek; }
	.more { position-anchor: --sb-peek; inset: auto; position-area: block-end span-inline-end; margin-block: 2px; position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline; }
	.menu { position-anchor: --sb-columns; inset: auto; position-area: block-end span-inline-start; margin-block-start: 4px; position-try-fallbacks: flip-block, flip-inline; }
}
.panel {
	display: grid;
	min-inline-size: 10rem;
	max-block-size: min(20rem, 70vh);
	overflow: auto;
	padding: 0.375rem;
	border: 1px solid var(--_border);
	background: var(--_head);
	clip-path: ${notch('var(--_n)')};
	border-radius: calc(var(--_radius) * (1 - var(--_notch)));
}
.option {
	display: flex;
	align-items: center;
	gap: 0.6rem;
	padding: 0.4rem 0.5rem;
	white-space: nowrap;
	cursor: pointer;
}
.option:hover { background: var(--_hover); }
.option input { flex: none; inline-size: 1rem; block-size: 1rem; margin: 0; accent-color: var(--_brand); cursor: inherit; }
.option:has(:disabled) { color: var(--_muted); cursor: default; }
.option:has(:disabled):hover { background: none; }
.columns:focus-visible, ::slotted(button:focus-visible) { outline: 2px solid var(--_focus); outline-offset: -2px; }
.option input:focus-visible { outline: 2px solid var(--_focus); outline-offset: 2px; }
.reset { all: unset; box-sizing: border-box; margin-block-start: 0.25rem; padding: 0.4rem 0.5rem; border-block-start: 1px solid var(--_line); color: var(--_label); white-space: nowrap; cursor: pointer; }
.reset:hover { background: var(--_hover); color: var(--_text); }
.reset:focus-visible { outline: 2px solid var(--_focus); outline-offset: -2px; }
.grid {
	flex: 1 1 auto;
	min-block-size: 0;
	block-size: calc(var(--rows) * var(--h) + 2px);
	border: 1px solid var(--_border);
	background: var(--_bg);
	clip-path: ${notch('var(--_n)')};
	border-radius: calc(var(--_radius) * (1 - var(--_notch)));
}
.grid[aria-busy] { cursor: progress; }
.head, .row {
	display: grid;
	grid-template-columns: var(--cols);
	min-inline-size: min-content;
	box-sizing: border-box;
	block-size: var(--h);
}
.head { background: var(--_head); color: var(--_label); border-block-end: 1px solid var(--_border); }
/* The weight goes on the cells: ch and em in --cols resolve in each row's own font. */
.th { position: relative; font-weight: 600; }
/* A peeking cell overflows its row, which clips it, so the list's scroll size never changes. */
.row { border-block-end: 1px solid var(--_line); background: var(--_bg); overflow-x: clip; }
.row:hover { background-color: var(--_hover); }
.row[aria-selected] { cursor: pointer; }
.row[aria-selected="true"] { background-image: linear-gradient(var(--_sel) 0 0); box-shadow: inset 2px 0 var(--_brand); }
.row[aria-selected="true"]:dir(rtl) { box-shadow: inset -2px 0 var(--_brand); }
.th, .cell {
	min-inline-size: 0;
	padding-inline: 0.75rem;
	line-height: calc(var(--h) - 1px);
	overflow: hidden;
	white-space: nowrap;
	text-overflow: ellipsis;
}
.th.sortable { padding: 0; }
.th button { all: unset; box-sizing: border-box; display: flex; gap: 0.4rem; align-items: center; inline-size: 100%; padding-inline: 0.75rem; cursor: pointer; }
.th button span { overflow: hidden; text-overflow: ellipsis; }
/* A clipped cell (data-peek, set on hover and focus) shows its whole text over its neighbours. */
.cell[data-peek]:is(:hover, :focus-within) {
	inline-size: max-content;
	min-inline-size: 100%;
	overflow: visible;
	z-index: 1;
	background: var(--_hover);
	box-shadow: 0.375rem 0 0.375rem -0.25rem var(--_peek);
}
.row[aria-selected="true"] > .cell[data-peek]:is(:hover, :focus-within) { background-image: linear-gradient(var(--_sel) 0 0); }
.cell[data-peek]:is(:hover, :focus-within):dir(rtl) { box-shadow: -0.375rem 0 0.375rem -0.25rem var(--_peek); }
/* The last column has nothing after it: it grows toward the start. */
.cell[data-peek]:last-of-type:is(:hover, :focus-within) { justify-self: end; box-shadow: -0.375rem 0 0.375rem -0.25rem var(--_peek); }
.cell[data-peek]:last-of-type:is(:hover, :focus-within):dir(rtl) { box-shadow: 0.375rem 0 0.375rem -0.25rem var(--_peek); }
/* The resize grip at a header's end: a line, dashed while --sb-notch is 1. */
.grip {
	position: absolute;
	inset-block: 0;
	inset-inline-end: 0;
	inline-size: 9px;
	display: flex;
	justify-content: center;
	cursor: col-resize;
	touch-action: none;
}
.grip::after {
	content: "";
	inline-size: 1px;
	margin-block: 6px;
	background: repeating-linear-gradient(var(--_border) 0 2px, transparent 2px calc(2px + 2px * var(--_notch)));
}
.grip:is(:hover, [data-drag])::after { inline-size: 3px; background: var(--_focus); }
.grip:focus-visible { outline: 2px solid transparent; }
.grip:focus-visible::after { inline-size: 3px; margin-block: 2px; background: var(--_focus); }
[data-align="center"] { text-align: center; }
[data-align="end"] { text-align: end; }
[data-align="center"] button { justify-content: center; }
[data-align="end"] button { justify-content: flex-end; }
/* The sort arrow, down for descending: faint until the column is the sort.
   Stepped at notch 1, a triangle at 0. */
.th button::after {
	content: "";
	flex: none;
	inline-size: 8px;
	block-size: 6px;
	background: currentColor;
	opacity: 0.35;
	clip-path: polygon(0px 0px, 8px 0px, calc(6.667px + 1.333px * var(--_notch)) 2px, calc(6.667px + -0.667px * var(--_notch)) 2px, calc(5.333px + 0.667px * var(--_notch)) 4px, calc(5.333px + -0.333px * var(--_notch)) 4px, calc(4px + 1px * var(--_notch)) 6px, calc(4px + -1px * var(--_notch)) 6px, calc(2.667px + 0.333px * var(--_notch)) 4px, calc(2.667px + -0.667px * var(--_notch)) 4px, calc(1.333px + 0.667px * var(--_notch)) 2px, calc(1.333px + -1.333px * var(--_notch)) 2px);
}
[aria-sort] button::after { opacity: 1; color: var(--_focus); }
[aria-sort="ascending"] button::after { rotate: 180deg; }
.head:focus-visible, .th:focus-visible, .th button:focus-visible, .cell:focus-visible { outline: 2px solid var(--_focus); outline-offset: -2px; }
/* Rich cells stay one line of inline boxes, so the row height never changes. */
.text { color: inherit; text-decoration: none; }
/* :where() leaves a linked badge its badge colours, with the underline. */
.text:where([href]) {
	color: var(--_focus);
	text-decoration: underline;
	text-decoration-color: color-mix(in oklch, currentColor 40%, transparent);
	text-underline-offset: 0.2em;
}
.text[href]:hover { text-decoration-color: currentColor; }
.suffix { margin-inline-start: 0.35em; color: var(--_muted); }
.suffix:empty { display: none; }
/* Several values: isolated items on one line, and between them a separator
   that is read out and copied but not shown. */
.item { position: relative; unicode-bidi: isolate; }
.item + .item { margin-inline-start: 0.35em; }
.item > [href] { display: inline-block; min-inline-size: 24px; line-height: normal; text-align: center; }
.sep { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
[data-tone], [data-hue] {
	--_tone: var(--sb-info, #65BFFF);
	padding-inline: 0.4em;
	border: 1px solid color-mix(in oklch, var(--_tone) 45%, transparent);
	background: color-mix(in oklch, var(--_tone) 16%, transparent);
	color: light-dark(color-mix(in oklab, var(--_tone) 70%, var(--_text)), var(--_tone));
	clip-path: ${notch('calc(2px * var(--_notch))')};
	border-radius: calc(4px * (1 - var(--_notch)));
}
[data-tone="success"] { --_tone: var(--sb-ok, #6EF59A); }
[data-tone="warning"] { --_tone: var(--sb-warn, #F5C451); }
[data-tone="danger"] { --_tone: var(--sb-danger, #F2777A); }
[data-tone="neutral"] { --_tone: var(--_muted); }
/* A hue badge: the page's --sb-hue-* lightness and chroma, else defaults
   for the colour scheme, readable at every hue on an opaque fill. */
[data-hue] {
	--_tone: light-dark(oklch(var(--sb-hue-l, 0.45) var(--sb-hue-c, 0.15) var(--_h)), oklch(var(--sb-hue-l, 0.86) var(--sb-hue-c, 0.12) var(--_h)));
	background: light-dark(oklch(var(--sb-hue-bg-l, 0.95) var(--sb-hue-bg-c, 0.04) var(--_h)), oklch(var(--sb-hue-bg-l, 0.32) var(--sb-hue-bg-c, 0.07) var(--_h)));
	color: var(--_tone);
}
.icon { inline-size: 1em; block-size: 1em; margin-inline-end: 0.3em; vertical-align: -0.125em; fill: currentColor; }
.icon:not(:has([href])) { display: none; }
.sprite, .vh { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
/* --_h: a rule per degree. A typed attr() or a data-style per item made a re-sort of 240 x 8 hue cells take twice as long. */
${Array.from({ length: 360 }, (_, i) => `[data-hue="${i}"]{--_h:${i}}`).join('')}
@media (forced-colors: active) {
	.th button::after { forced-color-adjust: none; background: CanvasText; }
	.row[aria-selected="true"] { forced-color-adjust: none; background: Highlight; color: HighlightText; }
	.text[href] { color: LinkText; }
	:is([data-tone], [data-hue]) { background: none; border-color: CanvasText; }
	.option:has(:disabled) { color: GrayText; }
	.columns:is(:hover, [aria-expanded="true"]) { forced-color-adjust: none; background: Highlight; color: HighlightText; outline-color: HighlightText; }
	.option:not(:has(:disabled)):hover { outline: 1px solid Highlight; outline-offset: -1px; }
	.row[aria-selected="true"] :is(.text, .suffix) { color: inherit; border-color: currentColor; }
	.cell[data-peek]:is(:hover, :focus):not(:focus-visible) { outline: 1px solid CanvasText; outline-offset: -1px; }
	.grip::after { forced-color-adjust: none; background: CanvasText; }
	.grip:is(:hover, :focus-visible, [data-drag])::after { background: Highlight; }
	.reset:hover { outline: 1px solid Highlight; outline-offset: -1px; }
}
`;
rocket('sb-data-table', {
    props: ({ bool, json, number, oneOf, string }) => ({
        columns: json.default(() => []).docs({ description: 'The columns: [{key, label?, width?, align?, sortable?, resizable?, min?, fit?}]. With resizable: resizable: false keeps a column\'s width, min is its narrowest (px, default 40), fit its width for the whole result (px). width is a CSS grid track (a number is px; default minmax(6rem, 1fr)); ch and em resolve in each row\'s own font, so style header text through ::part(column), never ::part(header); align is start, center or end. A row\'s value for a key is a scalar or a cell object {value, text?, suffix?, href?, tone?, hue?, symbol?, symbolLabel?, title?}, or a list of them (an array, or {value?, items}).' }),
        rows: json.default(() => []).docs({ description: 'The rows at hand, objects keyed by column: all of them, or the window the server sent, starting at row offset. A value is a scalar, or a cell object {value, text, suffix, href, tone, hue, symbol, symbolLabel, title}: text replaces the formatted value, suffix follows it muted, href (http, https or mailto) makes it a link, tone (info, success, warning, danger, neutral) a badge, hue (a number of degrees, taken mod 360) a badge in that hue when there is no tone, symbol the id of a <symbol> in the icons slot drawn before the text, symbolLabel the icon\'s name for screen readers, title a native tooltip on the text (only a supplement: it never shows on keyboard focus or touch). value is the sort key. Several values in one cell are a list: an array of scalars and cell objects, or {value?, items: [...]}, whose value is its sort key (else the first item\'s; an empty list sorts last). Nothing is rendered as HTML.' }),
        offset: number.min(0).docs({ description: 'Index of the first row in rows.' }),
        total: number.min(0).docs({ description: 'How many rows there are (at least offset plus the rows given).' }),
        rowKey: string.trim.default('id').docs({ description: 'The field that identifies a row, for the selection and sb-row-activate.' }),
        rowHeight: number.clamp(16, 200).default(36).docs({ description: 'The height of every row, in px: fixed, so the scroll position tells which rows are in view.' }),
        buffer: number.clamp(0, 20000).default(4000).docs({ description: 'How much to keep ready above and below the view, in px of rows.' }),
        sort: json.default(() => ({})).docs({ description: 'The order the rows are in: {key, dir: "asc" | "desc"}. The server sends it with the rows. When the table holds every row (offset 0, no more than total), a header click sorts them here too; otherwise it asks for the order (sb-sort). A new sort from the server wins.' }),
        loading: bool.docs({ description: 'Rows are on their way (bind it to data-indicator): the table is aria-busy.' }),
        selection: oneOf('none', 'single', 'multiple').default('none').docs({ description: 'How many rows can be selected.' }),
        selected: json.default(() => []).docs({ description: 'The selection: a JSON array of row keys. A new list from the server replaces it; the live value is the selected property.' }),
        label: string.trim.default('Table').docs({ description: 'Accessible name.' }),
        confirm: bool.docs({ description: 'Server-confirmed selection: :state(pending) while the local selection differs from the server\'s selected attribute (see revert()).' }),
        rev: number.docs({ description: 'Revision of the server\'s value, for commands: the server bumps it with every command it answers for this field, applied or refused. A new rev makes the selected attribute win even when it is unchanged, so a refused edit reverts.' }),
        pending: bool.docs({ description: 'The page\'s word that a command is on its way (e.g. data-attr:pending="$_saving"): :state(pending) and aria-busy while present. It adds to confirm\'s pending, never clears it.' }),
        name: string.trim.docs({ description: 'Name reported in sb-change, sb-columns and sb-export (e.g. the field of a command).' }),
        hiddenColumns: json.default(() => []).docs({ description: 'View state: the keys of the columns not shown, as a JSON array. A changed list from the server wins; the same list again keeps the user\'s choice. The live list is the hiddenColumns property. At least one column always shows.' }),
        columnPicker: bool.docs({ description: 'Show a Columns button in the toolbar, with a menu that shows and hides columns (sb-columns).' }),
        columnsLabel: string.trim.default('Columns').docs({ description: 'The Columns button\'s text, and the accessible name of its menu.' }),
        resizable: bool.docs({ description: 'The user can resize columns: a grip at each header\'s end (drag, double-click to fit), or Alt+Arrow to its separator.' }),
        widths: json.default(() => ({})).docs({ description: 'View state: widths in px by column key, {"name": 180}, over the columns\' width. A new object from the server wins, the same one keeps the user\'s; the live map is the widths property.' }),
        resizeHint: string.trim.default('Drag to resize, double-click to fit').docs({ description: 'The resize grip\'s tooltip.' }),
        resetWidthsLabel: string.trim.default('Reset column widths').docs({ description: 'The column picker\'s reset item.' }),
        listSeparator: string.default(', ').docs({ description: 'Read out and copied between the items of a cell that holds several values; not shown.' }),
        linksHint: string.trim.default('{count} links, F2 or Enter to choose').docs({ description: 'The description of a cell with several links ({count}: how many).' }),
    }),
    manifest: {
        slots: [
            { name: 'toolbar', description: 'Your own controls (e.g. export buttons), in a toolbar above the table, before the Columns button.' },
            { name: 'icons', description: 'An <svg> of <symbol>s with ids, never shown: cells name one in symbol. Copied into the table, again when it changes.' },
        ],
        events: [
            { name: 'sb-window', kind: 'custom-event', bubbles: true, composed: true, description: 'The view needs rows the table doesn\'t have (also on connect and on resize): detail { offset, count }, plus key and dir of the order to send them in. Answer with rows from that offset, offset and total.' },
            { name: 'sb-sort', kind: 'custom-event', bubbles: true, composed: true, description: 'A sortable header was clicked. detail: { key, dir }, plus the window to answer with (offset 0, count). Answer with those rows in that order, and the new sort; a table that holds every row has sorted them already.' },
            { name: 'sb-row-activate', kind: 'custom-event', bubbles: true, composed: true, description: 'Enter or a double click on a row (not on a link in it). detail: { key }.' },
            { name: 'sb-cell-activate', kind: 'custom-event', bubbles: true, composed: true, description: 'A click or middle click on a link in a cell, or Enter on its cell or link. detail: { key, column, value, index, href }: in a cell with several values, value is the item\'s and index its position (0 for a single value). Cancelable: preventDefault() stops the navigation, for an in-page action instead.' },
            { name: 'change', kind: 'event', bubbles: true, composed: true, description: 'The selection changed.' },
            { name: 'sb-change', kind: 'custom-event', bubbles: true, composed: true, description: 'The selection changed. detail: { name, value } (an array of row keys): ready for a command.' },
            { name: 'sb-export', kind: 'custom-event', bubbles: true, composed: true, description: 'requestExport(format) was called. detail: { name, format, sort: { key, dir }, columns, selected }: the order on screen, the keys of the shown columns in order, and the local selection. The page asks the server for the file; the table never builds one.' },
            { name: 'sb-columns', kind: 'custom-event', bubbles: true, composed: true, description: 'The user showed or hid a column in the column picker. detail: { name, hidden } (the keys of every hidden column). View state: not emitted for a change the server made or a property write.' },
            { name: 'sb-column-widths', kind: 'custom-event', bubbles: true, composed: true, description: 'The user resized a column (at the end of a drag, never during it). detail: { name, widths }, the whole map. Not emitted for the server\'s changes or a property write.' },
        ],
    },
    // Rendered once: rows, header and focus all flow through signals, so new
    // rows never rebuild the table (and take the keyboard focus with it).
    renderOnPropChange: false,
    setup: ({ $$, action, adoptStyles, cleanup, defineHostProp, effect, emit, emitCancellable, host, observeProps, overrideProp, props }) => {
        adoptStyles(host, styles);
        const $ = (s) => host.shadowRoot?.querySelector(s); // in the rendered template
        const root = () => host.shadowRoot;
        // What the server sent, in plain variables (only $$.rows or $$.list is rendered).
        // asked: the order an sb-sort of ours asked for, until rows in it arrive;
        // olds: the orders it replaced, until `until`; dropped: the rows of the
        // last answer not taken, which stay dropped.
        // shown: the rows as rendered, [row, index in the server's order]; said:
        // the server's last order, so only a new one replaces a local one.
        let data = [], off = 0, cols = [], sort = { key: '', dir: '' }, sorted, asked = null, expire = 0;
        let olds = new Set(), until = 0, dropped, shown = [], said;
        // all: every column; cols: the ones shown; hidden: the local list (view
        // state); forced: a column shown although the list hides every one.
        let all = [], hidden = keys(props.hiddenColumns), forced;
        // widths: the local map (view state); drag: a resize under way, now its width.
        let widths = sizes(props.widths), drag = null;
        let entered = null, painting = 0, measuring = 0;
        // hovered, focused: the cells that may peek; more: the cell whose whole
        // text the overlay (.more) shows.
        let hovered = null, focused = null, more = null, painted = '';
        const scrollers = () => [window, $('.grid')?.shadowRoot?.querySelector('.scroller')];
        const shut = () => {
            if (!more)
                return;
            more = null;
            const o = $('.more');
            o?.matches(':popover-open') && o.hidePopover();
            for (const s of scrollers())
                s?.removeEventListener('scroll', shut, true);
        };
        cleanup(shut);
        const orderOf = (o) => o.key + ' ' + o.dir;
        // lists: the shown rows' items by column, while some cell holds a list.
        let lists = null, filling = 0;
        // Link mode: the focus on a link in a cell, by row key, column key and its index among the cell's links.
        let linking = null;
        const linksOf = (cell) => [...(cell?.querySelectorAll('a[href]') ?? [])];
        const hintOf = (l, nf) => {
            const n = l.filter((v) => v.h).length;
            return n > 1 && props.linksHint.replace('{count}', nf.format(n));
        };
        // The list loop's cells are drawn here, as plain elements: a template per
        // item would compile its bindings again for every one.
        const drawn = new WeakMap(), SVG = 'http://www.w3.org/2000/svg';
        const make = (tag, cls, text, part = cls) => {
            const e = document.createElement(tag);
            e.className = cls;
            part && e.setAttribute('part', part);
            e.textContent = text;
            return e;
        };
        const fill = () => {
            filling = 0;
            if (!lists)
                return;
            const [nf] = intl(host), sep = props.listSeparator, hint = props.linksHint;
            let lost = false;
            for (const row of root().querySelectorAll('.row')) {
                const l = lists[+row.dataset.r - off];
                if (l)
                    for (const cell of row.children) {
                        const items = l[+cell.dataset.c] ?? [];
                        const sig = sep + hint + JSON.stringify(items);
                        if (drawn.get(cell) === sig)
                            continue;
                        drawn.set(cell, sig);
                        lost ||= cell.contains(root().activeElement);
                        const d = hintOf(items, nf);
                        d ? cell.setAttribute('aria-description', d) : cell.removeAttribute('aria-description');
                        cell.replaceChildren(...items.map((v, m) => {
                            const item = make('span', 'item', '');
                            const a = make('a', 'text', '');
                            a.setAttribute('part', 'text' + (v.h ? ' link' : '') + (v.n || v.hu ? ' badge' : ''));
                            if (v.h)
                                (a.href = v.h), (a.tabIndex = -1);
                            if (v.n)
                                a.dataset.tone = v.n;
                            else if (v.hu)
                                a.dataset.hue = v.hu;
                            if (v.ti)
                                a.title = v.ti;
                            if (v.sy) {
                                const svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use');
                                svg.setAttribute('class', 'icon');
                                svg.setAttribute('part', 'icon');
                                svg.setAttribute('aria-hidden', 'true');
                                svg.setAttribute('focusable', 'false');
                                use.setAttribute('href', '#' + v.sy);
                                svg.append(use);
                                a.append(svg);
                                if (v.sl)
                                    a.append(make('span', 'vh', v.sl, ''));
                            }
                            a.append(v.t);
                            if (m)
                                item.append(make('span', 'sep', sep, ''));
                            item.append(a, make('span', 'suffix', v.s));
                            return item;
                        }));
                    }
            }
            if (lost)
                refocus();
        };
        const keyAt = (i) => {
            const [r, j] = shown[i - off] ?? [];
            return r && String(raw(r[props.rowKey]) ?? j);
        };
        // Every row is here: the table sorts them itself.
        const whole = () => off === 0 && data.length >= props.total;
        const show = () => {
            shown = data.map((r, j) => [r, off + j]);
            const [nf, co] = intl(host);
            if (whole() && sort.key)
                shown.sort(compare(sort, co));
            // As JSON: data-for clones plain rows fast, and a signal's rows would
            // be proxies, which structuredClone refuses (a slow fallback).
            // Rows with a cell object or a list take the second loop, whose cells
            // fill() draws.
            const fancy = shown.some(([r]) => cols.some((c) => isCell(r?.[c.key]) || Array.isArray(r?.[c.key])));
            lists = fancy ? shown.map(([r]) => cols.map((c) => richItems(r?.[c.key], nf))) : null;
            const out = JSON.stringify(shown.map(([r], j) => ({ i: off + j, k: keyAt(off + j), c: lists ? lists[j].map(() => 0) : cols.map((c) => text(r?.[c.key], nf)) })));
            // Before the re-peek below, so it measures the new text.
            if (fancy)
                filling ||= requestAnimationFrame(fill);
            // Rows are reused by position: a peek belongs to the text they showed before.
            const now = lists ? out + JSON.stringify(lists) : out;
            if (now !== painted) {
                painted = now;
                shut();
                host.shadowRoot?.querySelectorAll('.cell[data-peek]').forEach((c) => c.removeAttribute('data-peek'));
                requestAnimationFrame(() => (peekCell(hovered, null), peekCell(focused, null)));
            }
            $$.rows = fancy ? '[]' : out;
            $$.list = fancy ? out : '[]';
            // Every key every time: a row's signal merges, so a missing key would keep its old value.
            $$.cols = JSON.stringify(cols.map((c) => ({ label: c.label, align: c.align, sortable: c.sortable, rz: c.rz, sort: sort.key === c.key ? (sort.dir === 'desc' ? 'descending' : 'ascending') : '' })));
        };
        // A new order starts at the top.
        const top = () => {
            if (sorted !== undefined && orderOf(sort) !== sorted)
                $('.grid')?.scrollToIndex?.(0);
            sorted = orderOf(sort);
        };
        $$.rows = '[]';
        $$.list = '[]';
        $$.fr = -1; // the focus cell (roving tabindex): row (-1 the header), column
        $$.fc = 0;
        $$.hasFocus = false;
        $$.menu = false;
        $$.slotted = false;
        // slotchange doesn't report a control hidden or shown in place.
        const tools = new MutationObserver(() => ($$.slotted = visible($('slot[name="toolbar"]'))));
        tools.observe(host, { subtree: true, attributeFilter: ['hidden', 'style'] });
        cleanup(() => tools.disconnect());
        action('toolbar', ({ el }) => ($$.slotted = visible(el)));
        // The page's sprite, <svg slot="icons"> (no slot shows it): copied in,
        // where a cell's <use href="#id"> can reach its symbols.
        const sheet = () => host.querySelector(':scope > [slot="icons"]');
        const icons = () => $('.sprite')?.replaceChildren(...[...(sheet()?.childNodes ?? [])].map((n) => n.cloneNode(true)));
        const sprite = new MutationObserver((rs) => rs.some((r) => (r.target === host ? r.type === 'childList' : r.attributeName === 'slot' || sheet()?.contains(r.target))) && icons());
        sprite.observe(host, { childList: true, subtree: true, attributes: true, characterData: true });
        cleanup(() => sprite.disconnect());
        queueMicrotask(icons);
        // The menu's checkboxes follow the columns. A focused one stays with its
        // column; when the server drops that column, the neighbour takes the focus.
        const options = (before) => {
            const menu = $('.menu');
            const box = menu?.matches(':popover-open') ? root().activeElement : null;
            const was = box && menu.contains(box) && box.dataset.k != null ? { key: before[+box.dataset.k]?.key, j: +box.dataset.k } : null;
            const on = new Set(cols.map((c) => c.key));
            $$.opts = JSON.stringify(all.map((c) => ({ l: c.label, h: !on.has(c.key), d: cols.length === 1 && on.has(c.key) })));
            if (was && menu)
                requestAnimationFrame(() => {
                    const boxes = [...menu.querySelectorAll('input')];
                    let j = all.findIndex((c) => c.key === was.key);
                    if (j < 0)
                        j = Math.min(was.j, boxes.length - 1);
                    // A disabled neighbour is skipped; with none left, the menu holds the focus.
                    const to = (boxes[j]?.disabled ? (boxes[j + 1] ?? boxes[j - 1]) : boxes[j]) ?? menu;
                    const at = root().activeElement, floor = !at && (!document.activeElement || document.activeElement === document.body);
                    if (to !== at && (menu.contains(at) || floor))
                        to.focus();
                });
        };
        // The tracks: a width the user set (or is dragging), else the column's own.
        const clamp = (c, w) => Math.round(Math.max(c.min, Math.min(widest, w)));
        const track = (c) => {
            const w = drag?.key === c.key ? drag.now : widths[c.key];
            return w != null ? clamp(c, w) + 'px' : typeof c.width === 'number' ? c.width + 'px' : c.width || 'minmax(6rem, 1fr)';
        };
        const ths = () => [...root().querySelectorAll('.head .th')];
        const widthOf = (j) => widths[cols[j]?.key] ?? Math.round(ths()[j]?.getBoundingClientRect().width ?? 0);
        // The separators' values follow the rendered widths.
        const measure = () => props.resizable &&
            !measuring &&
            (measuring = requestAnimationFrame(() => {
                measuring = 0;
                ths().forEach((th, j) => {
                    const g = th.querySelector('.grip'), c = cols[j];
                    if (!g || !c)
                        return;
                    const now = String(Math.round(th.getBoundingClientRect().width));
                    for (const [k, v] of [['aria-valuenow', now], ['aria-valuetext', now + ' px'], ['aria-valuemin', String(c.min)], ['aria-valuemax', String(widest)]])
                        g.getAttribute(k) !== v && g.setAttribute(k, v);
                });
            }));
        const retrack = () => {
            $$.tpl = cols.map(track).join(' ');
            measure();
        };
        // A width the user set: the page hears of it, with the whole map.
        const commit = (key, w) => {
            const was = widths[key];
            widths = { ...widths };
            if (w === undefined)
                delete widths[key];
            else
                widths[key] = w;
            retrack();
            if (was !== widths[key])
                emit('sb-column-widths', { name: props.name, widths: { ...widths } });
        };
        // Fit: the server's width for the column, else the widest of the rows at
        // hand (every row, when the table has them all), and never narrower than the header.
        const fitOf = (j) => {
            const c = cols[j], th = ths()[j];
            let w = 0;
            if (th) {
                const s = getComputedStyle(th), b = th.querySelector('button');
                w = textWidth(c.label, fontOf(s)) + (c.sortable && b ? pads(getComputedStyle(b)) + 8 + 0.4 * parseFloat(s.fontSize) : pads(s));
            }
            if (!c.fit) {
                const cell = root().querySelector('.row .cell'), s = getComputedStyle(cell ?? th ?? host);
                const font = fontOf(s), em = parseFloat(s.fontSize), pad = cell ? pads(s) : 24;
                const [nf] = intl(host);
                for (const r of data) {
                    // Items with their gaps; a link is at least 24px wide.
                    const l = richItems(r?.[c.key], nf);
                    w = Math.max(w, l.reduce((x, v) => x + Math.max(v.h ? 24 : 0, textWidth(v.t, font) + (v.n || v.hu ? 0.8 * em + 2 : 0) + (v.sy ? 1.3 * em : 0)) + (v.s ? textWidth(v.s, font) + 0.35 * em : 0), pad + (l.length - 1) * 0.35 * em));
                }
            }
            return clamp(c, Math.max(Math.ceil(w) + 1, c.fit ?? 0));
        };
        const layout = () => {
            const before = all;
            all = (Array.isArray(props.columns) ? props.columns : [])
                .filter((c) => c?.key != null)
                .map((c) => ({ key: String(c.key), label: String(c.label ?? c.key), width: c.width, align: align(c.align), sortable: !!c.sortable, rz: c.resizable !== false, min: px(c.min) ?? 40, fit: px(c.fit) }));
            const vis = all.filter((c) => !hidden.includes(c.key));
            forced = !vis.length && all[0]?.key;
            cols = vis.length ? vis : all.slice(0, 1);
            $$.al = cols.map((c) => c.align);
            $$.rz = props.resizable;
            $$.hint = props.resizeHint;
            $$.rlabel = props.resetWidthsLabel;
            retrack();
            $$.fc = Math.max(0, Math.min($$.fc, cols.length - 1));
            $$.picker = props.columnPicker;
            $$.clabel = props.columnsLabel;
            if (!props.columnPicker && $('.menu')?.matches(':popover-open'))
                $('.menu').hidePopover();
            options(before);
        };
        // Moves the DOM focus to the tab stop (the header row while its row is
        // not rendered: a tabindex on the list would take its rows out of the
        // tab order), also after the rows re-rendered: only when the focus is in
        // the table or fell on the floor, never when the user moved on.
        const refocus = (scroll) => requestAnimationFrame(() => {
            const active = document.activeElement, inner = root().activeElement;
            if (!$$.hasFocus || (active && active !== document.body && active !== host) || (inner && !$('.grid').contains(inner)) || inner?.classList.contains('grip'))
                return;
            let cell = $('.grid [tabindex="0"]'), a;
            // Link mode: back to the same link of the same row, wherever it went.
            const n = linking ? shown.findIndex((_, j) => keyAt(off + j) === linking.k) : -1, j = linking ? cols.findIndex((c) => c.key === linking.c) : -1;
            const to = n >= 0 && j >= 0 ? $(`.grid .row[data-r="${off + n}"] [data-c="${j}"]`) : null;
            if (to)
                (cell = to), ($$.fr = off + n), ($$.fc = j), (a = to.querySelectorAll('a[href]')[linking.m]);
            const el = a ?? cell ?? $('.head');
            if (el && root().activeElement !== el)
                el.focus({ preventScroll: true });
            if (scroll && cell && $$.fr >= 0)
                cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
        const shape = () => cols.map((c) => c.key).join('\n');
        const take = () => {
            const was = shape();
            layout();
            $$.label = props.label;
            $$.mode = props.selection;
            $$.h = props.rowHeight;
            $$.buf = props.buffer;
            $$.loading = props.loading;
            const key = String(props.sort?.key ?? '');
            const now = { key, dir: !key ? '' : props.sort.dir === 'desc' ? 'desc' : 'asc' };
            const order = orderOf(now);
            // While our sb-sort is unanswered, only its order is taken, and for a
            // while after it rows in an order it replaced are late answers to
            // earlier windows, which would put that order back. An order the
            // server sends on its own wins.
            if (asked ? order !== orderOf(asked) : olds.has(order) && performance.now() < until) {
                dropped = props.rows;
                // Columns shown or hidden meanwhile show at once, with the rows at hand.
                if (shape() !== was)
                    show();
            }
            else if (props.rows !== dropped) {
                asked = null;
                clearTimeout(expire);
                if (order !== said)
                    (said = order), (sort = now);
                data = Array.isArray(props.rows) ? props.rows : [];
                off = props.offset;
                show();
                $$.n = Math.max(props.total, off + data.length);
                $$.off = off;
                // No rows: no total, so the list asks for its first window.
                $$.tot = $$.n || false;
                // Out of focus, the tab stop stays on a row that is rendered.
                if (!$$.hasFocus && ($$.fr < off || $$.fr >= off + data.length))
                    $$.fr = -1;
                top();
                refocus();
            }
            else
                show(); // new columns
        };
        take();
        // One take() for every attribute a morph or a signal patch changes at once.
        let queued = false;
        const later = () => queued || ((queued = true), queueMicrotask(() => peek(() => ((queued = false), take()))));
        observeProps(later);
        cleanup(() => clearTimeout(expire));
        // Selection: $$.sel is the local one, the attribute the server's.
        $$.sel = keys(props.selected);
        overrideProp('selected', () => peek(() => [...$$.sel]), (v) => peek(() => ($$.sel = keys(v))));
        // Hidden columns are view state: never pending, and revert() leaves them.
        overrideProp('hiddenColumns', () => peek(() => [...hidden]), (v) => peek(() => ((hidden = keys(v)), take())));
        // Widths too: by key, so a hidden column keeps its width for when it shows again.
        overrideProp('widths', () => peek(() => ({ ...widths })), (v) => peek(() => ((widths = sizes(v)), take())));
        // A new selected or hidden-columns attribute from the server wins, even [] on a fresh element;
        // the same one again keeps the user's choice, and a removed one is ignored (morphs strip reflected ones).
        const words = {};
        const heard = (k) => {
            const a = host.getAttribute(k);
            const news = a !== null && a !== words[k];
            words[k] = a;
            return news;
        };
        // A new rev makes the server's selection win even when it is the same.
        heard('selected'), heard('hidden-columns'), heard('widths'), heard('rev');
        const watch = new MutationObserver(() => peek(() => {
            const s = heard('selected'), r = heard('rev');
            if (s || r)
                $$.sel = keys(props.selected);
            if (heard('hidden-columns'))
                (hidden = keys(props.hiddenColumns)), later();
            if (heard('widths'))
                (widths = sizes(props.widths)), later();
        }));
        watch.observe(host, { attributeFilter: ['selected', 'hidden-columns', 'widths', 'rev'] });
        cleanup(() => watch.disconnect());
        // The header resizes with the table: the separators' values follow.
        const sized = new ResizeObserver(() => measure());
        queueMicrotask(() => { const h = $('.head'); h && sized.observe(h); });
        cleanup(() => (sized.disconnect(), cancelAnimationFrame(painting), cancelAnimationFrame(measuring)));
        // With confirm, :state(pending) marks a selection the server hasn't
        // confirmed yet (compared as sets); revert() returns to the server's.
        const int = internalsOf(host), states = int.states;
        const same = (a, b) => a.toSorted().join('\n') === b.toSorted().join('\n');
        // keys(): the teardown deletes $$.sel, then runs the effect below once more.
        const sync = () => peek(() => {
            states[props.pending || (props.confirm && !same(keys($$.sel), keys(props.selected))) ? 'add' : 'delete']('pending');
            int.ariaBusy = props.pending ? 'true' : null;
        });
        effect(() => (JSON.stringify($$.sel), sync()));
        observeProps(sync);
        defineHostProp('revert', { value: () => peek(() => (($$.sel = keys(props.selected)), sync())) });
        // The server has the rows and builds the file: the table only says what
        // is on screen (its order, not an unanswered sb-sort) and what is picked.
        defineHostProp('requestExport', {
            value: (format = 'csv') => peek(() => emit('sb-export', { name: props.name, format: String(format), sort: { key: sort.key, dir: sort.dir }, columns: cols.map((c) => c.key), selected: keys($$.sel) })),
        });
        const pick = (i, toggle) => {
            const k = keyAt(i);
            if (props.selection === 'none' || k == null)
                return;
            const has = $$.sel.includes(k);
            if (has && !toggle)
                return;
            $$.sel = props.selection === 'multiple' ? (has ? $$.sel.filter((x) => x !== k) : [...$$.sel, k]) : has ? [] : [k];
            emit('change');
            emit('sb-change', { name: props.name, value: [...$$.sel] });
        };
        const activate = (i) => {
            const k = keyAt(i);
            if (k != null)
                emit('sb-row-activate', { key: k });
        };
        // Rows in view: the list's height minus the header's.
        const inView = () => Math.max(1, Math.floor(($('.grid').clientHeight - $('.head').offsetHeight) / props.rowHeight));
        // The list asks for a window: ask the page, with the order to send it in.
        action('window', ({ evt }) => {
            const e = evt;
            e.stopPropagation();
            emit('sb-window', { offset: e.detail.offset, count: e.detail.count, ...(asked ?? sort) });
        });
        action('sort', (_, j) => {
            const c = cols[j];
            $$.fr = -1;
            $$.fc = j;
            if (!c?.sortable)
                return;
            const next = { key: c.key, dir: sort.key === c.key && sort.dir === 'asc' ? 'desc' : 'asc' };
            // The window to answer with: the top one, the view and its buffers.
            const count = inView() + 1 + 2 * Math.ceil(props.buffer / props.rowHeight);
            // With every row here, sort them now; the page still hears of it.
            if (whole())
                return (sort = next), show(), top(), refocus(), emit('sb-sort', { ...next, offset: 0, count });
            olds.add(orderOf(sort)).add(orderOf(asked ?? sort));
            asked = next;
            olds.delete(orderOf(next));
            until = performance.now() + 10000;
            // A sort that never comes back (or comes back in another order) stops
            // holding the rows up after a while.
            clearTimeout(expire);
            expire = setTimeout(() => peek(() => ((asked = null), take())), 5000);
            emit('sb-sort', { ...asked, offset: 0, count });
        });
        // Clicks on rows, heard on the grid (a cell's focusin moved the focus
        // there). The clicks of a double click don't select twice.
        const rowOf = (evt) => evt.target.closest('.row')?.dataset.r;
        const follow = (evt, a) => {
            const i = +a.closest('.row').dataset.r, c = cols[+a.closest('[data-c]').dataset.c];
            const v = shown[i - off]?.[0]?.[c?.key], l = listOf(v), item = a.closest('.item');
            const index = item ? [...item.parentElement.children].indexOf(item) : 0;
            if (c && !emitCancellable('sb-cell-activate', { key: keyAt(i), column: c.key, value: raw(l ? l[index] : v) ?? null, index, href: a.href }))
                evt.preventDefault();
        };
        action('click', ({ evt }) => {
            const e = evt;
            const a = e.target.closest('a[href]');
            if (a)
                return follow(e, a);
            e.detail < 2 && rowOf(e) && pick(+rowOf(e), props.selection === 'multiple');
        });
        // A middle click opens a link in a new tab: the page may cancel that too.
        action('aux', ({ evt }) => { const e = evt, a = e.button === 1 && e.target.closest('a[href]'); a && follow(e, a); });
        action('activate', ({ evt }) => !evt.target.closest('a[href]') && rowOf(evt) && activate(+rowOf(evt)));
        // Focus can also arrive by Tab or a click: keep the roving focus in step.
        action('focusin', ({ evt }) => {
            $$.hasFocus = true;
            const c = evt.target.closest?.('[data-c]');
            if (c)
                ($$.fr = +c.closest('[data-r]').dataset.r), ($$.fc = +c.dataset.c);
            const at = c ? linksOf(c).indexOf(evt.target) : -1;
            linking = at >= 0 ? { k: keyAt($$.fr), c: cols[$$.fc]?.key, m: at } : null;
            const was = focused;
            if ((focused = cellOf(evt)) !== was)
                peekCell(focused, was), focused && open(focused);
            if (evt.target.classList?.contains('grip') && cols[$$.fc])
                entered = { key: cols[$$.fc].key, w: widths[cols[$$.fc].key] };
        });
        // Only a clipped cell gets data-peek, while it is hovered or focused.
        const peekCell = (cell, was) => {
            if (was && was !== hovered && was !== focused)
                was.removeAttribute('data-peek');
            if (cell && cell !== more && !cell.hasAttribute('data-peek') && cell.scrollWidth > cell.clientWidth)
                cell.setAttribute('data-peek', '');
        };
        // A keyboard-focused cell whose one-line peek runs past the table's
        // visible edge shows its text in the overlay instead (not on hover, so it
        // never covers the row a pointer aims at; not with links, which a copy
        // can't follow). A frame later, after the scroll that brought it in view.
        const open = (cell) => requestAnimationFrame(() => {
            const o = $('.more'), g = $('.grid');
            if (!o || !g || more || cell !== focused || !cell.hasAttribute('data-peek') || !cell.matches(':focus-visible') || cell.querySelector('a[href]'))
                return;
            const b = g.getBoundingClientRect(), r = cell.getBoundingClientRect();
            if (r.left >= b.left - 1 && r.right <= b.right + 1)
                return;
            more = cell;
            cell.removeAttribute('data-peek');
            o.firstElementChild.textContent = cell.textContent;
            o.style.setProperty('--_w', b.width + 'px');
            o.showPopover();
            for (const s of scrollers())
                s?.addEventListener('scroll', shut, true);
            if (anchors)
                return;
            const c = cell.getBoundingClientRect(), h = o.offsetHeight, rtl = host.matches(':dir(rtl)');
            Object.assign(o.style, { position: 'fixed', inset: 'auto', top: (c.bottom + h + 2 > innerHeight ? c.top - h - 2 : c.bottom + 2) + 'px', [rtl ? 'right' : 'left']: (rtl ? innerWidth - c.right : c.left) + 'px' });
        });
        const cellOf = (evt) => evt.target.closest?.('.row .cell') ?? null;
        action('over', ({ evt }) => {
            const was = hovered;
            if ((hovered = cellOf(evt)) !== was)
                peekCell(hovered, was);
        });
        action('leave', () => {
            const was = hovered;
            peekCell((hovered = null), was);
        });
        action('focusout', ({ evt }) => {
            // A cell re-rendered away also "loses" focus, but that's not leaving
            // (refocus picks it up): decide a frame later, when it is gone.
            const t = evt.target;
            if (t === more)
                shut();
            if (t === focused)
                peekCell((focused = null), t);
            requestAnimationFrame(() => t.isConnected && !$('.grid')?.contains(host.shadowRoot?.activeElement ?? null) && (($$.hasFocus = false), (linking = null)));
        });
        // Resizing by pointer: the grip holds the pointer, the tracks follow once
        // a frame, and the width is committed when the button goes up.
        action('gripDown', ({ el, evt }, j) => peek(() => {
            const e = evt, c = cols[j], th = ths()[j];
            if (e.button !== 0 || !c?.rz || !props.resizable || !th)
                return;
            e.preventDefault();
            const g = el, w = Math.round(th.getBoundingClientRect().width);
            g.setPointerCapture(e.pointerId);
            g.setAttribute('data-drag', '');
            drag = { key: c.key, x: e.clientX, w, now: w, rtl: getComputedStyle(host).direction === 'rtl', id: e.pointerId, el: g };
        }));
        const pointAt = (e) => {
            const c = drag && all.find((x) => x.key === drag.key);
            if (c && e.pointerId === drag.id)
                drag.now = clamp(c, drag.w + (e.clientX - drag.x) * (drag.rtl ? -1 : 1));
        };
        action('gripMove', ({ evt }) => peek(() => {
            if (!drag)
                return;
            pointAt(evt);
            painting ||= requestAnimationFrame(() => peek(() => ((painting = 0), drag && retrack())));
        }));
        const drop = (keep) => {
            const d = drag;
            if (!d)
                return;
            drag = null;
            cancelAnimationFrame(painting);
            painting = 0;
            d.el.removeAttribute('data-drag');
            if (keep && d.now !== d.w)
                commit(d.key, d.now);
            else
                retrack();
        };
        action('gripUp', ({ evt }) => peek(() => (drag && pointAt(evt), drop(true))));
        action('gripCancel', () => peek(() => drop(false)));
        action('fit', ({ evt }, j) => peek(() => {
            evt?.stopPropagation();
            if (cols[j]?.rz && props.resizable)
                commit(cols[j].key, fitOf(j));
        }));
        action('resetWidths', () => peek(() => ((widths = {}), retrack(), emit('sb-column-widths', { name: props.name, widths: {} }))));
        // The keys on a separator; Enter, Tab and Escape return to the header,
        // and Escape restores the width it had when the focus came.
        const gripKey = (evt, grip) => {
            const j = +grip.closest('[data-c]').dataset.c, c = cols[j];
            if (!c)
                return;
            const back = () => $('.head [tabindex="0"]')?.focus();
            switch (evt.key) {
                case 'ArrowRight':
                case 'ArrowLeft': {
                    const grow = (evt.key === 'ArrowRight') !== (getComputedStyle(host).direction === 'rtl');
                    commit(c.key, clamp(c, widthOf(j) + (grow ? 1 : -1) * (evt.shiftKey ? 32 : 8)));
                    break;
                }
                case 'Home':
                    commit(c.key, c.min);
                    break;
                case 'End':
                    commit(c.key, fitOf(j));
                    break;
                case 'Escape':
                    evt.stopPropagation();
                    if (entered?.key === c.key)
                        commit(c.key, entered.w);
                    back();
                    break;
                case 'Enter':
                case 'Tab':
                    back();
                    break;
                case 'ArrowUp':
                case 'ArrowDown':
                case 'PageUp':
                case 'PageDown':
                case ' ':
                    break;
                default:
                    return;
            }
            evt.preventDefault();
        };
        // The column menu: a popover (auto: light dismiss and Escape are the
        // browser's) that holds the focus like a dialog.
        action('menu', ({ el, evt }) => peek(() => {
            const menu = el, button = $('.columns');
            // Closing with the focus inside: it goes back to the button, or to the
            // grid when the server took the picker away.
            if (evt.newState !== 'open')
                return menu.contains(root().activeElement) && (props.columnPicker ? button : ($('.grid [tabindex="0"]') ?? $('.head'))).focus();
            if (anchors)
                return;
            const r = button.getBoundingClientRect();
            const rtl = host.matches(':dir(rtl)');
            Object.assign(menu.style, { position: 'fixed', inset: 'auto', top: r.bottom + 4 + 'px', [rtl ? 'left' : 'right']: (rtl ? r.left : document.documentElement.clientWidth - r.right) + 'px' });
        }));
        action('menuToggle', ({ el, evt }) => peek(() => {
            $$.menu = evt.newState === 'open';
            if ($$.menu)
                (el.querySelector('input:not(:disabled)') ?? el).focus();
        }));
        action('menuKey', ({ el, evt }) => {
            // The browser closes the menu. Stopped here, the Escape can't also
            // close a drawer or popover the table sits in.
            const e = evt;
            if (e.key === 'Escape')
                return e.stopPropagation();
            if (e.key !== 'Tab')
                return;
            e.preventDefault();
            const f = [...el.querySelectorAll('input:not(:disabled), .reset')].filter((x) => x.checkVisibility());
            const i = f.indexOf(root().activeElement);
            f[i < 0 ? (e.shiftKey ? f.length - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + f.length) % f.length]?.focus();
        });
        // A checkbox: the column shows or hides at once, and the page hears of
        // it. The list is the user's view, so a forced column counts as shown.
        action('pickColumn', ({ evt }) => peek(() => {
            const box = evt.target, c = all[+box.dataset.k];
            if (!c)
                return;
            hidden = hidden.filter((k) => k !== c.key && k !== forced);
            if (!box.checked)
                hidden.push(c.key);
            take();
            emit('sb-columns', { name: props.name, hidden: [...hidden] });
        }));
        // The grid keys of WAI-ARIA; moves past the rendered rows scroll there,
        // and the rows come with the next window.
        action('key', ({ evt: e }) => {
            const evt = e, target = evt.target;
            const last = cols.length - 1;
            const grip = target.closest('.grip');
            if (grip)
                return gripKey(evt, grip);
            // The first Escape closes the overlay, and only that: an sb-modal around the table gets the next.
            if (more && evt.key === 'Escape' && !evt.defaultPrevented)
                return evt.preventDefault(), evt.stopPropagation(), shut();
            // Alt+Arrow on a header: to its separator.
            if (evt.altKey && (evt.key === 'ArrowRight' || evt.key === 'ArrowLeft') && target.closest('.head') && props.resizable && cols[$$.fc]?.rz) {
                evt.preventDefault();
                return ths()[$$.fc]?.querySelector('.grip')?.focus();
            }
            if (evt.altKey || evt.metaKey || last < 0)
                return;
            // Links in a cell: F2 (or Enter, with several) enters link mode, where Tab
            // moves between them, and Escape or F2 returns to the cell.
            const cell = target.closest('.row [data-c]'), links = linksOf(cell), at = links.indexOf(target);
            if (at >= 0 && evt.key === 'Tab') {
                const to = links[at + (evt.shiftKey ? -1 : 1)];
                // Past the last link the browser's Tab goes on from the cell, out of the table.
                if (to || evt.shiftKey)
                    evt.preventDefault();
                return (to ?? cell).focus();
            }
            if (evt.key === 'F2' || (evt.key === 'Escape' && at >= 0 && !evt.defaultPrevented)) {
                if (at >= 0)
                    cell.focus();
                else if (target === cell && links.length)
                    links[0].focus();
                else
                    return;
                evt.stopPropagation();
                return evt.preventDefault();
            }
            let r = $$.fr, c = $$.fc;
            switch (evt.key) {
                case 'ArrowDown':
                    r++;
                    break;
                case 'ArrowUp':
                    r--;
                    break;
                case 'ArrowRight':
                case 'ArrowLeft':
                    c += (evt.key === 'ArrowLeft') === (getComputedStyle(host).direction === 'rtl') ? 1 : -1;
                    break;
                case 'Home':
                    if (evt.ctrlKey)
                        r = -1;
                    c = 0;
                    break;
                case 'End':
                    if (evt.ctrlKey)
                        r = $$.n - 1;
                    c = last;
                    break;
                case 'PageDown':
                    r += inView() - 1 || 1;
                    break;
                case 'PageUp':
                    r = r < 0 ? r : Math.max(0, r - (inView() - 1 || 1));
                    break;
                case ' ':
                case 'Enter': {
                    // A header's sort button clicks itself, and so does a cell's link
                    // (its click emits sb-cell-activate).
                    if (r < 0)
                        return target.localName === 'button' || evt.preventDefault();
                    const a = evt.key === 'Enter' && links.length && (links[at] ?? (links.length === 1 ? links[0] : null));
                    a ? a.click() : evt.key === 'Enter' && links.length ? links[0].focus() : evt.key === 'Enter' ? activate(r) : pick(r, true);
                    return evt.preventDefault();
                }
                default:
                    return;
            }
            evt.preventDefault();
            linking = null;
            r = Math.max(-1, Math.min(r, $$.n - 1));
            c = Math.max(0, Math.min(c, last));
            if (r !== $$.fr || c !== $$.fc)
                shut();
            $$.fr = r;
            $$.fc = c;
            if (r >= 0)
                $('.grid').scrollToIndex?.(r, { block: 'nearest' });
            refocus(true);
        });
    },
    // Runs on every connect, after the render.
    onFirstRender: ({ $$, refs }) => {
        const { grid, parts, tools } = refs;
        grid.append(...parts.childNodes);
        $$.slotted = visible(tools);
    },
    render: ({ html }) => {
        // $$rows (plain cells) or $$list (cell objects and lists; fill() draws
        // their cells): the same rows either way.
        // r?. and || '[]': data-for can re-evaluate once with its signals gone.
        const loop = (list, content) => html `
			<!-- No ids on these repeated elements: the morph would park and move them.
			     Few bindings per cell: each one is compiled again for every row. -->
			<template data-for="r in JSON.parse($$${list} || '[]')">
				<div class="row" part="row" role="row"
					data-attr:part="$$mode !== 'none' && $$sel.includes(r?.k) ? 'row selected' : 'row'"
					data-attr="{'data-r': r?.i, 'aria-rowindex': r?.i + 2, 'aria-selected': $$mode === 'none' ? null : String($$sel.includes(r?.k))}">
					<template data-for="v, j in r?.c">
						<div class="cell" part="cell" role="gridcell"
							data-attr="{'data-c': j, 'data-align': $$al.at(j)}"
							data-attr:tabindex="j === $$fc && r?.i === $$fr ? 0 : -1"
							data-text="${content ? null : 'v'}">${content}</div>
					</template>
				</div>
			</template>
		`;
        return html `
		<svg class="sprite" aria-hidden="true"></svg>
		<div class="toolbar" part="toolbar" data-show="$$picker || $$slotted">
			<slot name="toolbar" data-ref:tools data-on:slotchange="@toolbar()"></slot>
			<button type="button" class="columns" part="columns-button" popovertarget="columns" aria-haspopup="dialog" aria-controls="columns"
				data-show="$$picker" data-attr:aria-expanded="String(!!$$menu)" data-text="$$clabel"></button>
		</div>
		<div id="columns" class="menu" part="columns-menu" popover="auto" role="dialog" aria-modal="true" tabindex="-1"
			data-attr:aria-label="$$clabel"
			data-on:beforetoggle="@menu()" data-on:toggle="@menuToggle()" data-on:keydown="@menuKey()"
			data-on:input="evt.stopPropagation()" data-on:change="@pickColumn()">
			<div class="panel">
				<template data-for="o, j in JSON.parse($$opts || '[]')">
					<label class="option" part="column-option"><input type="checkbox" data-attr="{'data-k': j, disabled: o?.d}" data-effect="el.checked = !o?.h"><span data-text="o?.l"></span></label>
				</template>
				<button type="button" class="reset" part="reset-widths" data-show="$$rz" data-on:click="@resetWidths()" data-text="$$rlabel"></button>
			</div>
		</div>
		<sb-virtual-scroll class="grid" part="grid" role="grid" aria-readonly="true" data-ref:grid
			data-attr="{'item-size': $$h, buffer: $$buf, offset: $$off, total: $$tot, 'aria-label': $$label, 'aria-rowcount': $$n + 1, 'aria-multiselectable': $$mode === 'multiple' && 'true', 'aria-busy': $$loading && 'true'}"
			data-style:--h="$$h + 'px'" data-style:--rows="$$n + 1" data-style:--cols="$$tpl"
			data-on:sb-window="@window()" data-on:keydown="@key()" data-on:focusin="@focusin()" data-on:focusout="@focusout()"
			data-on:click="@click()" data-on:auxclick="@aux()" data-on:dblclick="@activate()"
			data-on:pointerover="@over()" data-on:pointerleave="@leave()"></sb-virtual-scroll>
		<div class="more" popover="manual" aria-hidden="true"><div class="panel" part="peek"></div></div>
		<!-- The header and the rows are rendered here and handed to the list (onFirstRender): a list
		     upgraded before this template is scoped would take their $$ bindings for its own. -->
		<div hidden data-ref:parts>
			<div slot="header" class="head" part="header" role="row" aria-rowindex="1" data-r="-1" tabindex="-1">
				<template data-for="c, j in JSON.parse($$cols || '[]')">
					<div class="th" part="column" role="columnheader"
						data-class:sortable="c?.sortable"
						data-attr:data-c="j"
						data-attr:data-align="c?.align"
						data-attr:aria-sort="c?.sort || null"
						data-attr:aria-label="c?.label"
						data-attr:tabindex="c?.sortable ? null : $$fr < 0 && j === $$fc ? 0 : -1">
						<button type="button" data-show="c?.sortable" data-attr:tabindex="$$fr < 0 && j === $$fc ? 0 : -1" data-on:click="@sort(j)"><span data-text="c?.label"></span></button>
						<span data-show="!c?.sortable" data-text="c?.label"></span>
						<span class="grip" part="column-grip" role="separator" aria-orientation="vertical" tabindex="-1"
							data-show="$$rz && c?.rz" data-attr="{'aria-label': c?.label, title: $$hint}"
							data-on:pointerdown="@gripDown(j)" data-on:pointermove="@gripMove()" data-on:pointerup="@gripUp()"
							data-on:pointercancel="@gripCancel()" data-on:lostpointercapture="@gripUp()" data-on:dblclick="@fit(j)"></span>
					</div>
				</template>
			</div>
			${loop('rows', null)}
			${loop('list', html ``)}
		</div>
	`;
    },
});
