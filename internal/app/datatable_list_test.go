package app_test

import "testing"

// TestDataTableLists checks several values in one sb-data-table cell: the
// items render in order with their own links, tones and suffixes, a hidden
// separator between them; sorting by the first item or the list's value,
// empty lists last; an array row key keeps "a,b"; sb-cell-activate reports
// the item; link mode with real keys (F2, Enter, Tab, Shift+Tab, Escape, an
// arrow), also through a re-render and inside an sb-modal; and reused rows
// keep no items of the row they showed before.
func TestDataTableLists(t *testing.T) {
	copyRows(t, probeCDP(t, "/", pdPrelude+dataTableListJS))
}

const dataTableListJS = `
const cdp = (...cmds) => fetch('/__probe/cdp', { method: 'POST', body: JSON.stringify(cmds) }).then((r) => r.json())
const KEYS = { Tab: ['Tab', 9], Escape: ['Escape', 27], F2: ['F2', 113], Enter: ['Enter', 13, '\r'], ArrowDown: ['ArrowDown', 40] }
const key = async (k, modifiers = 0) => {
	const [code, vk, text] = KEYS[k]
	await cdp(
		{ method: 'Input.dispatchKeyEvent', params: { type: text ? 'keyDown' : 'rawKeyDown', key: k, code, windowsVirtualKeyCode: vk, text, modifiers } },
		{ method: 'Input.dispatchKeyEvent', params: { type: 'keyUp', key: k, code, windowsVirtualKeyCode: vk, modifiers } },
	)
	await settle()
}
const step = async (name, fn) => {
	try {
		await fn()
	} catch (e) {
		rows.push({ step: name, error: String(e?.stack || e) })
	}
}
const clean = (s) => s.replace(/[⁨⁩]/g, '')
const cols = [{ key: 'name', label: 'Name', sortable: true }, { key: 'weeks', label: 'Weeks', sortable: true }, { key: 'people', label: 'People' }, { key: 'issues', label: 'Issues', sortable: true }]
const data = [
	{ id: 'a', name: 'Alpha', weeks: ['KW 51', 'KW 53'], people: [{ value: 'u1', text: 'Anna', href: '/u/1' }, { value: 'u2', text: 'Ben', href: '/u/2' }],
		issues: { value: 2, items: [{ value: 'ABC-1', href: 'https://example.com/ABC-1', tone: 'success', suffix: 'Done' }, { value: 'ABC-2', href: 'https://example.com/ABC-2', tone: 'warning' }] } },
	{ id: 'b', name: 'Beta', weeks: ['KW 2', ['nested', 'flat'], [['x', 'y']]], people: { value: 'u3', text: 'Cleo', href: '/u/3' }, issues: { value: 1, items: [] } },
	{ id: 'c', name: 'Gamma', weeks: [], people: 'Dora', issues: { items: [{ value: 'ABC-3', href: 'https://example.com/ABC-3' }] } },
]
const make = async (attrs, parent = document.body) => {
	await customElements.whenDefined('sb-data-table')
	const el = document.createElement('sb-data-table')
	for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, typeof v === 'string' ? v : JSON.stringify(v))
	el.style.blockSize = '16rem'
	parent.append(el)
	await until(() => el.shadowRoot?.querySelectorAll('.row .item').length)
	await settle(150)
	return el
}
const rowsOf = (el) => [...el.shadowRoot.querySelectorAll('.row')]
const cellOf = (el, name, j) => rowsOf(el).find((r) => r.querySelector('[data-c="0"]').textContent === name)?.querySelector('[data-c="' + j + '"]')
const names = (el) => rowsOf(el).map((r) => clean(r.querySelector('[data-c="0"]').textContent))
// Every cell of a row: its text, and per item its href, tone and suffix.
const dump = (el) => rowsOf(el).map((r) => [...r.querySelectorAll('.cell')].map((c) => clean(c.textContent) + '|' + [...c.querySelectorAll('a')].map((a) => (a.getAttribute('href') || '') + ' ' + (a.dataset.tone || '')).join(';')).join(' / '))
const u = (p) => new URL(p, document.baseURI).href
const cell = (text, ...links) => text + '|' + links.join(';')
const want = {
	Alpha: [cell('Alpha', ' '), cell('KW 51, KW 53', ' ', ' '), cell('Anna, Ben', u('/u/1') + ' ', u('/u/2') + ' '), cell('ABC-1Done, ABC-2', 'https://example.com/ABC-1 success', 'https://example.com/ABC-2 warning')].join(' / '),
	Beta: [cell('Beta', ' '), cell('KW 2, nested, flat, x,y', ' ', ' ', ' ', ' '), cell('Cleo', u('/u/3') + ' '), cell('')].join(' / '),
	Gamma: [cell('Gamma', ' '), cell(''), cell('Dora', ' '), cell('ABC-3', 'https://example.com/ABC-3 ')].join(' / '),
}
const focused = () => document.activeElement?.shadowRoot?.activeElement ?? document.activeElement
const after = document.createElement('button')
after.textContent = 'after'
const activations = []
addEventListener('sb-cell-activate', (e) => (e.preventDefault(), activations.push(e.detail)))

const el = await make({ columns: cols, rows: data, 'row-key': 'id' })
el.after(after)
await settle(150)

await step('render', async () => {
	check('cells', dump(el), [want.Alpha, want.Beta, want.Gamma])
	const weeks = cellOf(el, 'Alpha', 1)
	const sep = weeks.querySelector('.sep').getBoundingClientRect()
	check('the separator is in the text, not on screen', [weeks.textContent, sep.width <= 1 && sep.height <= 1], ['KW 51, KW 53', true])
	check('items are isolated parts', [...weeks.querySelectorAll('.item')].map((i) => [i.getAttribute('part'), getComputedStyle(i).unicodeBidi]), [['item', 'isolate'], ['item', 'isolate']])
	check('a gap between items', Math.abs(parseFloat(getComputedStyle(weeks.querySelectorAll('.item')[1]).marginInlineStart) - 0.35 * parseFloat(getComputedStyle(weeks).fontSize)) < 0.1, true)
	check('linked items are at least 24px wide', [...cellOf(el, 'Alpha', 2).querySelectorAll('a')].every((a) => a.getBoundingClientRect().width >= 24), true)
	check('parts of the linked badge', cellOf(el, 'Alpha', 3).querySelector('a').getAttribute('part'), 'text link badge')
	check('links are not tab stops', [...el.shadowRoot.querySelectorAll('.row a[href]')].map((a) => a.getAttribute('tabindex')), ['-1', '-1', '-1', '-1', '-1', '-1'])
	check('several links: a description', [cellOf(el, 'Alpha', 2).getAttribute('aria-description'), cellOf(el, 'Alpha', 3).getAttribute('aria-description'), cellOf(el, 'Beta', 2).getAttribute('aria-description')], ['2 links, F2 or Enter to choose', '2 links, F2 or Enter to choose', null])
	check('one line: rows keep their height', [...new Set(rowsOf(el).map((r) => r.getBoundingClientRect().height))], [36])
})

await step('sort', async () => {
	const [, weeks, , issues] = el.shadowRoot.querySelectorAll('.th button')
	weeks.click()
	await settle(150)
	check('by the first item, empty last', names(el), ['Beta', 'Alpha', 'Gamma'])
	check('no items leak into reused rows', dump(el), [want.Beta, want.Alpha, want.Gamma])
	weeks.click()
	await settle(150)
	check('descending, empty still last', names(el), ['Alpha', 'Beta', 'Gamma'])
	issues.click()
	await settle(150)
	check('by the list\'s value', names(el), ['Beta', 'Alpha', 'Gamma'])
	check('and still no leak', dump(el), [want.Beta, want.Alpha, want.Gamma])
	check('descriptions follow their rows', rowsOf(el).map((r) => r.querySelector('[data-c="2"]').getAttribute('aria-description')), [null, '2 links, F2 or Enter to choose', null])
	el.shadowRoot.querySelectorAll('.th button')[0].click()
	await settle(150)
	check('back by name', names(el), ['Alpha', 'Beta', 'Gamma'])
})

await step('sb-cell-activate', async () => {
	activations.length = 0
	cellOf(el, 'Alpha', 2).querySelectorAll('a')[1].click()
	cellOf(el, 'Beta', 2).querySelector('a').click()
	check('the item and its index', activations, [
		{ key: 'a', column: 'people', value: 'u2', index: 1, href: new URL('/u/2', document.baseURI).href },
		{ key: 'b', column: 'people', value: 'u3', index: 0, href: new URL('/u/3', document.baseURI).href },
	])
})

await step('link mode', async () => {
	const prevented = []
	const log = (e) => ['Escape', 'Tab'].includes(e.key) && prevented.push(e.key + ':' + e.defaultPrevented)
	addEventListener('keydown', log)
	const people = cellOf(el, 'Alpha', 2)
	people.focus()
	await settle()
	await key('F2')
	check('F2: the first link', focused().textContent, 'Anna')
	await key('Tab')
	check('Tab: the next link', focused().textContent, 'Ben')
	await key('Tab', 8)
	check('Shift+Tab: the one before', focused().textContent, 'Anna')
	await key('Tab', 8)
	check('Shift+Tab before the first: the cell', focused() === people, true)
	await key('Enter')
	check('Enter with several links: the first', focused().textContent, 'Anna')
	await key('Tab')
	activations.length = 0
	await key('Enter')
	check('Enter on a link follows that link', activations.map((a) => [a.value, a.index]), [['u2', 1]])
	prevented.length = 0
	await key('Escape')
	check('Escape: back to the cell', focused() === people, true)
	await key('Escape')
	// In link mode the Escape stops at the table: only the second reaches the window.
	check('Escape is handled only in link mode', prevented, ['Escape:false'])
	await key('F2')
	await key('F2')
	check('F2 again: back to the cell', focused() === people, true)
	await key('F2')
	await key('ArrowDown')
	check('an arrow ends link mode and moves', focused() === cellOf(el, 'Beta', 2), true)
	activations.length = 0
	await key('Enter')
	check('Enter on a cell with one link follows it', activations.map((a) => [a.value, a.index]), [['u3', 0]])
	people.focus()
	await key('F2')
	await key('Tab')
	prevented.length = 0
	await key('Tab')
	check('Tab past the last link leaves the table', [focused() === after, prevented], [true, ['Tab:false']])
	removeEventListener('keydown', log)

	people.focus()
	await key('F2')
	await key('Tab')
	el.setAttribute('rows', JSON.stringify([{ id: 'z', name: 'Aaron', weeks: ['KW 1'], people: [{ value: 'u9', text: 'Zoe', href: '/u/9' }, { value: 'u8', text: 'Yan', href: '/u/8' }], issues: 'none' }, ...data]))
	await settle(300)
	const f = focused()
	check('a re-render keeps the focus on the link', [f?.textContent, f?.closest('.row')?.querySelector('[data-c="0"]').textContent], ['Ben', 'Alpha'])
	await key('Escape')
	check('and link mode with it', focused() === cellOf(el, 'Alpha', 2), true)
})

await step('a clipped cell in link mode', async () => {
	const t = await make({ columns: [{ key: 'name', width: '5rem' }, { key: 'people', width: '5rem' }, { key: 'x' }], rows: [{ id: 1, name: 'One', people: data[0].people, x: 'x' }] })
	const c = t.shadowRoot.querySelector('.row [data-c="1"]')
	c.focus()
	await key('F2')
	await key('Tab')
	const ben = focused(), r = ben.getBoundingClientRect(), cr = c.getBoundingClientRect()
	check('the focused link peeks into view', [ben.textContent, c.hasAttribute('data-peek'), getComputedStyle(c).overflow, r.right <= cr.right + 0.5], ['Ben', true, 'visible', true])
	t.remove()
})

await step('in an sb-modal', async () => {
	await Promise.race([customElements.whenDefined('sb-modal'), new Promise((_, no) => setTimeout(() => no(new Error('sb-modal is not defined')), 5000))])
	const modal = document.createElement('sb-modal')
	document.body.append(modal)
	const t = await make({ columns: cols, rows: data }, modal)
	modal.show()
	await settle(300)
	cellOf(t, 'Alpha', 2).focus()
	await key('F2')
	await key('Escape')
	check('Escape in link mode leaves the modal open', [modal.isOpen, focused() === cellOf(t, 'Alpha', 2)], [true, true])
	await key('Escape')
	check('Escape on a cell closes the modal', modal.isOpen, false)
	modal.remove()
})

await step('array row keys', async () => {
	const t = await make({ selection: 'single', columns: [{ key: 'name' }], rows: [{ id: ['a', 'b'], name: ['x', 'y'] }] })
	rowsOf(t)[0].click()
	await settle()
	check('an array key stays "a,b"', t.selected, ['a,b'])
	t.remove()
})

check('no page errors', errors, [])
await report()
`
