package app_test

import "testing"

// TestDataTablePeek checks sb-data-table's long text in Chrome, with real keys
// and pointer input: a keyboard-focused cell whose text doesn't fit even its
// one-line peek shows the whole text wrapped in the peek overlay, below the
// cell or above it near the bottom; hover and clicks never open it, nor do
// short or link cells; Escape closes it and keeps the focus (a second Escape
// closes an sb-modal around the table), and moving the focus closes it. Rows
// reused after a sort keep no stale data-peek or title. STARBASE_SHOTS=<dir>
// saves screenshots in Deep Space and Daylight.
func TestDataTablePeek(t *testing.T) {
	copyRows(t, probeCDP(t, "/", dataTablePeekJS))
}

const dataTablePeekJS = `
await customElements.whenDefined('sb-data-table')
await customElements.whenDefined('sb-modal')
const settle = (ms = 80) => new Promise((r) => setTimeout(r, ms))
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
const out = []
let group = ''
const check = (step, got, want) => out.push({ step: group + ': ' + step, got: JSON.stringify(got), want: JSON.stringify(want) })
addEventListener('error', (e) => out.push({ step: group, error: 'page: ' + (e.error?.stack || e.message) }))
const cdp = async (...cmds) => {
	const r = await fetch('/__probe/cdp', { method: 'POST', body: JSON.stringify(cmds) })
	if (!r.ok) throw new Error('cdp: ' + (await r.text()))
	return r.json()
}
const keyCodes = { ArrowLeft: 37, ArrowRight: 39, ArrowUp: 38, ArrowDown: 40, Escape: 27, Tab: 9 }
const press = async (key) => {
	const p = { key, code: key, windowsVirtualKeyCode: keyCodes[key] }
	await cdp({ method: 'Input.dispatchKeyEvent', params: { type: 'rawKeyDown', ...p } }, { method: 'Input.dispatchKeyEvent', params: { type: 'keyUp', ...p } })
	await frame()
	await frame()
}
const rect = (e) => e.getBoundingClientRect()
const center = (e) => { const r = rect(e); return [r.left + r.width / 2, r.top + r.height / 2] }
const mouse = (type, x, y, extra = {}) => cdp({ method: 'Input.dispatchMouseEvent', params: { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', ...extra } })
const click = async (e) => {
	const [x, y] = center(e)
	await mouse('mouseMoved', x, y)
	await mouse('mousePressed', x, y, { clickCount: 1 })
	await mouse('mouseReleased', x, y, { clickCount: 1 })
	await frame()
}
const shot = (name, el, pad = 8) => { const r = rect(el); return cdp({ method: 'shot', params: { name, clip: { x: r.left + scrollX - pad, y: r.top + scrollY - pad, width: r.width + 2 * pad, height: r.height + 2 * pad } } }) }
const $ = (el, s) => el.shadowRoot.querySelector(s)
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)]
const isOpen = (el) => $(el, '.more').matches(':popover-open')
const shown = (el) => $(el, '.more .panel').textContent
const cellAt = (el, r, j) => $$(el, '.row')[r].querySelectorAll('.cell')[j]
const groups = []
const test = (name, f) => groups.push([name, f])

const long = 'Proxima Centauri b orbits within the habitable zone of the closest star to the Sun, and its year lasts a little over eleven days, so a cell this long wraps over several lines'
const long2 = 'Barnard\'s Star is a red dwarf about six light years away, the fastest moving star in the sky as seen from Earth, and it has at least one planet discovered by radial velocity'
const columns = [{ key: 'a', label: 'A', width: '8rem', sortable: true }, { key: 'b', label: 'B', width: '10rem' }, { key: 'c', label: 'C', width: '8rem' }]
const data = [...Array(30).keys()].map((i) => ({
	id: i,
	a: 'row ' + String(i).padStart(2, '0'),
	b: i === 1 ? 'short' : i === 2 ? long2 : i === 3 ? 'a bit longer than its column' : long,
	c: i === 4 ? { value: 'a link with a text far too long for its column', href: 'https://example.com/' } : 'c ' + i,
}))
const make = async (attrs, parent = document.body, style = '') => {
	const el = document.createElement('sb-data-table')
	for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, typeof v === 'string' ? v : JSON.stringify(v))
	el.style.cssText = 'block-size: 20rem; inline-size: 560px; ' + style
	parent.prepend(el)
	await settle(150)
	await frame()
	return el
}

test('overlay', async () => {
	const el = await make({ columns, rows: data })
	const out0 = cellAt(el, 0, 1)
	await mouse('mouseMoved', ...center(out0))
	await frame()
	await frame()
	check('hover peeks on one line, no overlay', [out0.hasAttribute('data-peek'), isOpen(el)], [true, false])
	await click(cellAt(el, 2, 1))
	await frame()
	check('a click focuses but opens no overlay', [el.shadowRoot.activeElement === cellAt(el, 2, 1), isOpen(el)], [true, false])
	await mouse('mouseMoved', 1400, 990)
	await press('ArrowUp')
	await press('ArrowDown')
	const cell = cellAt(el, 2, 1)
	check('the keyboard focus on a long cell opens it', [el.shadowRoot.activeElement === cell, isOpen(el)], [true, true])
	const panel = $(el, '.more .panel'), p = rect(panel), c = rect(cell), g = rect($(el, '.grid'))
	check('it holds the whole text', shown(el), long2)
	check('aria-hidden', $(el, '.more').getAttribute('aria-hidden'), 'true')
	check('wrapped over lines', p.height > 3 * parseFloat(getComputedStyle(panel).lineHeight), true)
	check('below the cell, from its start', [Math.round(p.top - c.bottom) >= 0 && p.top - c.bottom < 8, Math.abs(p.left - c.left) <= 1], [true, true])
	check('no wider than the table or 40ch', [p.width <= g.width + 1, p.width <= 40 * parseFloat(getComputedStyle(panel).fontSize)], [true, true])
	check('inside the viewport', [p.left >= 0, p.right <= innerWidth, p.bottom <= innerHeight], [true, true, true])
	check('the cell stays in its track instead of peeking', [cell.hasAttribute('data-peek'), Math.round(c.width) === Math.round(rect(cellAt(el, 1, 1)).width)], [false, true])
	check('pointers go through it', getComputedStyle($(el, '.more')).pointerEvents, 'none')
	document.documentElement.dataset.sbTheme = 'deep-space'
	await frame()
	await shot('data-table-peek-deep-space', el, 8)
	document.documentElement.dataset.sbTheme = 'daylight'
	await frame()
	await shot('data-table-peek-daylight', el, 8)
	delete document.documentElement.dataset.sbTheme
	await frame()

	await press('Escape')
	check('Escape closes it and keeps the focus', [isOpen(el), el.shadowRoot.activeElement === cell], [false, true])
	await press('ArrowDown')
	check('ArrowDown to a cell that fits its one-line peek: no overlay', [isOpen(el), cellAt(el, 3, 1).hasAttribute('data-peek')], [false, true])
	await press('ArrowDown')
	check('the next long cell opens it again', [isOpen(el), shown(el)], [true, long])
	await press('ArrowDown')
	check('and the next long cell has its own text', [isOpen(el), el.shadowRoot.activeElement === cellAt(el, 5, 1)], [true, true])
	await press('ArrowRight')
	check('a short cell: closed', isOpen(el), false)
	await press('ArrowUp')
	check('a link cell keeps only the one-line peek', [el.shadowRoot.activeElement === cellAt(el, 4, 2), cellAt(el, 4, 2).hasAttribute('data-peek'), isOpen(el)], [true, true, false])
	await press('ArrowLeft')
	check('back on a long cell', isOpen(el), true)
	$(el, '.grid').shadowRoot.querySelector('.scroller').scrollTop += 20
	await frame()
	check('a scroll closes it', isOpen(el), false)
	await press('ArrowUp')
	await press('ArrowDown')
	check('open again', isOpen(el), true)
	el.setAttribute('rows', JSON.stringify(data.map((r) => ({ ...r, b: r.b + '.' }))))
	await frame()
	check('new rows close it', isOpen(el), false)
	await press('Tab')
	check('focus gone: closed', isOpen(el), false)
	el.remove()
})

test('near the bottom', async () => {
	scrollTo(0, 0)
	const el = await make({ columns, rows: data }, document.body, 'position: fixed; inset-block-end: 4px; inset-inline-start: 20px; block-size: 7rem')
	const rows = $$(el, '.row'), g = rect($(el, '.grid'))
	const last = rows.findLastIndex((r) => rect(r).bottom <= g.bottom - 2 && r.querySelectorAll('.cell')[1].textContent === long)
	cellAt(el, last, 0).focus()
	await press('ArrowRight')
	const cell = cellAt(el, last, 1), p = rect($(el, '.more .panel'))
	check('open', [el.shadowRoot.activeElement === cell, isOpen(el)], [true, true])
	check('above the cell, inside the viewport', [p.bottom <= rect(cell).top + 1, p.top >= 0], [true, true])
	el.remove()
})

test('in an sb-modal', async () => {
	const box = document.createElement('div')
	box.innerHTML = '<sb-modal heading="Stars"></sb-modal>'
	document.body.prepend(box)
	const modal = box.firstElementChild
	const el = await make({ columns, rows: data }, modal, 'inline-size: 500px')
	modal.setAttribute('open', '')
	const dlg = modal.shadowRoot.querySelector('dialog')
	await settle(200)
	cellAt(el, 1, 1).focus()
	await press('ArrowDown')
	check('open inside the modal', [dlg.open, isOpen(el), shown(el)], [true, true, long2])
	await press('Escape')
	check('the first Escape closes only the overlay', [isOpen(el), dlg.open, el.shadowRoot.activeElement === cellAt(el, 2, 1)], [false, true, true])
	await press('Escape')
	await settle(150)
	check('the second Escape closes the modal', dlg.open, false)
	box.remove()
})

test('stale peek and title after a sort', async () => {
	const rows = [
		{ id: 1, a: 'b', b: { value: long, title: 'Tip' }, c: 1 },
		{ id: 2, a: 'a', b: { value: 'short' }, c: 2 },
		{ id: 3, a: 'c', b: { value: 'x', title: '' }, c: 3 },
	]
	const el = await make({ columns, rows })
	const title = () => $$(el, '.row').map((r) => r.querySelector('[data-c="1"] a').getAttribute('title'))
	check('title on the text', title(), ['Tip', null, null])
	const first = cellAt(el, 0, 1)
	await mouse('mouseMoved', ...center(first))
	await frame()
	check('the hovered long cell peeks', first.hasAttribute('data-peek'), true)
	$(el, '.th button').click()
	await frame()
	await frame()
	check('after a sort the short text there keeps no data-peek', [first.textContent, first.hasAttribute('data-peek')], ['short', false])
	check('and its title is gone', title(), [null, 'Tip', null])
	await mouse('mouseMoved', ...center(cellAt(el, 1, 1)))
	await frame()
	check('the long one peeks where it went', cellAt(el, 1, 1).hasAttribute('data-peek'), true)
	await mouse('mouseMoved', 1400, 990)
	el.remove()
})

test('forced colours', async () => {
	await cdp({ method: 'Emulation.setEmulatedMedia', params: { features: [{ name: 'forced-colors', value: 'active' }] } })
	await frame()
	const el = await make({ columns, rows: data })
	cellAt(el, 1, 1).focus()
	await press('ArrowDown')
	const probe = document.createElement('i')
	probe.style.color = 'CanvasText'
	document.body.append(probe)
	const s = getComputedStyle($(el, '.more .panel'))
	check('open', isOpen(el), true)
	check('a border in CanvasText', [s.borderTopWidth, s.borderTopStyle, s.borderTopColor], ['1px', 'solid', getComputedStyle(probe).color])
	await shot('data-table-peek-forced', el, 8)
	probe.remove()
	el.remove()
	await cdp({ method: 'Emulation.setEmulatedMedia', params: { features: [{ name: 'forced-colors', value: 'none' }] } })
})

for (const [name, f] of groups) {
	group = name
	try {
		await f()
	} catch (e) {
		out.push({ step: name, error: String(e.stack || e) })
	}
}
await fetch('/__probe/result', { method: 'POST', body: JSON.stringify(out) })
`
