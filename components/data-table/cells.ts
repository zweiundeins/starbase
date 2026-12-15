// sb-data-table's cells: what a row's values are, how they sort, and the
// elements fill() draws for them. Nothing here is ever parsed as markup.

// A row from the server: its values by column key. A value is a scalar, a
// cell object {value, text, suffix, href, tone, hue, symbol, symbolLabel,
// title}, or a list: an array of those, or a cell object with items (and
// value, its sort key).
export type Row = Record<string, unknown>
export type Cell = { value?: unknown; text?: unknown; suffix?: unknown; href?: unknown; tone?: unknown; hue?: unknown; symbol?: unknown; symbolLabel?: unknown; title?: unknown; items?: unknown }

export type Sort = { key: string; dir: '' | 'asc' | 'desc' }
// A row as rendered, and its index in the server's order.
export type Shown = [Row | undefined, number]

// Cells: numbers in the reader's format (4,242.5), isolated so a minus sign
// stays in front in right-to-left text; the rest as text.
export const text = (v: unknown, nf: Intl.NumberFormat) => (typeof v === 'number' ? '⁨' + nf.format(v) + '⁩' : String(v ?? ''))
export const isCell = (v: unknown): v is Cell => v !== null && typeof v === 'object' && !Array.isArray(v)
export const raw = (v: unknown) => (isCell(v) ? v.value : v)
// A list's items, nested arrays flattened once (deeper ones show as text); null for one value.
export const listOf = (v: unknown): unknown[] | null => {
	const l = Array.isArray(v) ? v : isCell(v) && Array.isArray(v.items) ? v.items : null
	return l && l.flat()
}
export const tones = new Set<unknown>(['info', 'success', 'warning', 'danger', 'neutral'])
// Only http, https and mailto links: javascript:, data: and the rest stay text.
export const link = (href: unknown) => {
	try {
		const u = new URL(String(href), document.baseURI)
		return ['http:', 'https:', 'mailto:'].includes(u.protocol) && u.href
	} catch {
		return false
	}
}
// What fill() draws for a value: t the text, s the suffix, h a checked href,
// n the tone, hu the hue (whole degrees), sy the icon's symbol id, sl its
// label, ti the tooltip. Nothing here is ever parsed as markup.
export type Rich = { t: string; s: string; h: string | false; n: string | false; hu: string; sy: string; sl: string; ti: string }
export const rich = (v: unknown, nf: Intl.NumberFormat): Rich => {
	if (!isCell(v)) return { t: text(v, nf), s: '', h: false, n: false, hu: '', sy: '', sl: '', ti: '' }
	const n = tones.has(v.tone) ? String(v.tone) : false
	const sy = typeof v.symbol === 'string' && /^[\w-]+$/.test(v.symbol) ? v.symbol : ''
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
	}
}
// A cell's items as rich() shows each: one for a single value.
export const richItems = (v: unknown, nf: Intl.NumberFormat) => (listOf(v) ?? [v]).map((x) => rich(x, nf))
// Local sorting: numbers by value, the rest as text in the reader's order
// (numeric: "Io 2" before "Io 10"); missing values last in both directions.

const missing = (v: unknown) => v == null || v === ''
const keyOf = (v: unknown) => (isCell(v) ? (v.value ?? v.text) : v)
// A list sorts by its value, else by its first item; an empty one is missing.
export const sortKey = (v: unknown) => {
	const l = listOf(v)
	return l ? ((isCell(v) ? v.value : null) ?? keyOf(l[0])) : keyOf(v)
}
export const keys = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : [])
export const compare =
	({ key, dir }: Sort, collator: Intl.Collator) =>
	([a]: Shown, [b]: Shown) => {
		const x = sortKey(a?.[key]), y = sortKey(b?.[key])
		if (missing(x) || missing(y)) return Number(missing(x)) - Number(missing(y))
		return (dir === 'desc' ? -1 : 1) * (typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y)))
	}

const SVG = 'http://www.w3.org/2000/svg'
export const make = (tag: string, cls: string, content: string, part = cls) => {
	const e = document.createElement(tag)
	e.className = cls
	part && e.setAttribute('part', part)
	e.textContent = content
	return e
}
export const item = (v: Rich, m: number, sep: string) => {
	const box = make('span', 'item', '')
	const a = make('a', 'text', '') as HTMLAnchorElement
	a.setAttribute('part', 'text' + (v.h ? ' link' : '') + (v.n || v.hu ? ' badge' : ''))
	if (v.h) (a.href = v.h), (a.tabIndex = -1)
	if (v.n) a.dataset.tone = v.n
	else if (v.hu) a.dataset.hue = v.hu
	if (v.ti) a.title = v.ti
	if (v.sy) {
		const svg = document.createElementNS(SVG, 'svg'), use = document.createElementNS(SVG, 'use')
		svg.setAttribute('class', 'icon')
		svg.setAttribute('part', 'icon')
		svg.setAttribute('aria-hidden', 'true')
		svg.setAttribute('focusable', 'false')
		use.setAttribute('href', '#' + v.sy)
		svg.append(use)
		a.append(svg)
		if (v.sl) a.append(make('span', 'vh', v.sl, ''))
	}
	a.append(v.t)
	if (m) box.append(make('span', 'sep', sep, ''))
	box.append(a)
	if (v.s) box.append(make('span', 'suffix', v.s))
	return box
}
