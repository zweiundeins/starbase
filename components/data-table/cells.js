// Generated from cells.ts by `go tool task ts`: edit the TypeScript, not this file.
// sb-data-table's cells: what a row's values are, how they sort, and the
// elements fill() draws for them. Nothing here is ever parsed as markup.
// Cells: numbers in the reader's format (4,242.5), isolated so a minus sign
// stays in front in right-to-left text; the rest as text.
export const text = (v, nf) => (typeof v === 'number' ? '⁨' + nf.format(v) + '⁩' : String(v ?? ''));
export const isCell = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
export const raw = (v) => (isCell(v) ? v.value : v);
// A list's items, nested arrays flattened once (deeper ones show as text); null for one value.
export const listOf = (v) => {
    const l = Array.isArray(v) ? v : isCell(v) && Array.isArray(v.items) ? v.items : null;
    return l && l.flat();
};
export const tones = new Set(['info', 'success', 'warning', 'danger', 'neutral']);
// Only http, https and mailto links: javascript:, data: and the rest stay text.
export const link = (href) => {
    try {
        const u = new URL(String(href), document.baseURI);
        return ['http:', 'https:', 'mailto:'].includes(u.protocol) && u.href;
    }
    catch {
        return false;
    }
};
export const rich = (v, nf) => {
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
export const richItems = (v, nf) => (listOf(v) ?? [v]).map((x) => rich(x, nf));
// Local sorting: numbers by value, the rest as text in the reader's order
// (numeric: "Io 2" before "Io 10"); missing values last in both directions.
const missing = (v) => v == null || v === '';
const keyOf = (v) => (isCell(v) ? (v.value ?? v.text) : v);
// A list sorts by its value, else by its first item; an empty one is missing.
export const sortKey = (v) => {
    const l = listOf(v);
    return l ? ((isCell(v) ? v.value : null) ?? keyOf(l[0])) : keyOf(v);
};
export const keys = (v) => (Array.isArray(v) ? v.map(String) : []);
export const compare = ({ key, dir }, collator) => ([a], [b]) => {
    const x = sortKey(a?.[key]), y = sortKey(b?.[key]);
    if (missing(x) || missing(y))
        return Number(missing(x)) - Number(missing(y));
    return (dir === 'desc' ? -1 : 1) * (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)));
};
const SVG = 'http://www.w3.org/2000/svg';
export const make = (tag, cls, content, part = cls) => {
    const e = document.createElement(tag);
    e.className = cls;
    part && e.setAttribute('part', part);
    e.textContent = content;
    return e;
};
export const item = (v, m, sep) => {
    const box = make('span', 'item', '');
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
        box.append(make('span', 'sep', sep, ''));
    box.append(a);
    if (v.s)
        box.append(make('span', 'suffix', v.s));
    return box;
};
