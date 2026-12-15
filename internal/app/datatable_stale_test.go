package app_test

import "testing"

// TestDataTableCellsDontLeak: rows are reused by position, so a cell without a
// suffix, link or tone must not keep the one the row showed before a sort or a
// new window (a cell from another row, with its live link).
func TestDataTableCellsDontLeak(t *testing.T) {
	copyRows(t, probeBundle(t, "/", pdPrelude+dataTableLeakJS, nil))
}

const dataTableLeakJS = `
try {
	const cols = [{ key: 'name', label: 'Name', sortable: true }, { key: 'v', label: 'V' }]
	const el = document.createElement('sb-data-table')
	el.setAttribute('row-key', 'id')
	el.setAttribute('columns', JSON.stringify(cols))
	el.setAttribute('rows', JSON.stringify([
		{ id: 1, name: 'b', v: { value: 'one', suffix: 'SUF', href: 'https://evil.example/', tone: 'danger' } },
		{ id: 2, name: 'a', v: { text: 'two' } },
		{ id: 3, name: 'c', v: 3 },
	]))
	document.body.prepend(el)
	await customElements.whenDefined('sb-data-table')
	await until(() => el.shadowRoot?.querySelectorAll('.row').length >= 3)
	await settle(150)
	const dump = () => [...el.shadowRoot.querySelectorAll('.row')].map((r) => {
		const a = r.querySelector('[data-c="1"] a')
		return [a.textContent.replace(/[\u2068\u2069]/g, ''), (r.querySelector('[data-c="1"] .suffix')?.textContent ?? ''), a.getAttribute('href') || '', a.dataset.tone || ''].join('|')
	})
	check('before', dump(), ['one|SUF|https://evil.example/|danger', 'two|||', '3|||'])
	el.shadowRoot.querySelector('.th button').click()
	await settle(250)
	check('after a sort', dump(), ['two|||', 'one|SUF|https://evil.example/|danger', '3|||'])
	el.setAttribute('rows', JSON.stringify([{ id: 4, name: 'd', v: 'plain' }, { id: 5, name: 'e', v: { value: 'x', tone: 'info' } }]))
	await settle(250)
	check('new rows', dump(), ['plain|||', 'x|||info'])
} catch (e) { rows.push({ step: 'script', error: String(e?.stack || e) }) }
await report()
`
