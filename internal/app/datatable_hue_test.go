package app_test

import "testing"

// TestDataTableHuesAndIcons checks sb-data-table's hue badges and icons in
// Chrome: hue values and tone's precedence, the text's contrast on its badge
// for every 15 degrees on Deep Space and Daylight (plain, hovered, selected,
// linked), forced colours, symbols from the icons slot (resolved, refused,
// labelled, copied again when the sprite changes), the fit width, and keys
// that don't leak after a sort. STARBASE_SHOTS=<dir> saves screenshots.
func TestDataTableHuesAndIcons(t *testing.T) {
	copyRows(t, probeCDP(t, "/", pdPrelude+dataTableHueJS))
}

const dataTableHueJS = `
const cdp = async (...cmds) => {
	const r = await fetch('/__probe/cdp', { method: 'POST', body: JSON.stringify(cmds) })
	if (!r.ok) throw new Error('cdp: ' + (await r.text()))
	return r.json()
}
const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
const rect = (e) => e.getBoundingClientRect()
const shot = (name, el, pad = 8) => { const r = rect(el); return cdp({ method: 'shot', params: { name, clip: { x: r.left + scrollX - pad, y: r.top + scrollY - pad, width: r.width + 2 * pad, height: r.height + 2 * pad } } }) }
const mouse = (x, y) => cdp({ method: 'Input.dispatchMouseEvent', params: { type: 'mouseMoved', x, y, button: 'none' } })
const sprite = '<svg slot="icons"><symbol id="i-user" viewBox="0 0 16 16"><rect width="16" height="16"/></symbol><symbol id="i-dot" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/></symbol></svg>'
const make = async (attrs, { theme = 'deep-space', icons = '' } = {}) => {
	const wrap = document.createElement('div')
	wrap.dataset.sbTheme = theme
	wrap.style.padding = '8px'
	const el = document.createElement('sb-data-table')
	for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, typeof v === 'string' ? v : JSON.stringify(v))
	el.style.cssText = 'block-size: 40rem; inline-size: 700px'
	el.innerHTML = icons
	wrap.append(el)
	document.body.prepend(wrap)
	await until(() => el.shadowRoot?.querySelectorAll('.row').length >= (attrs.rows?.length ?? 0))
	await frame()
	return el
}
const $ = (el, s) => el.shadowRoot.querySelector(s)
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)]
const texts = (a) => a.textContent.replace(/[⁨⁩]/g, '')

// Contrast as WCAG reckons it, from what Chrome paints: the row, its
// selection tint, the cell, the badge, then the text over them.
const cv = document.createElement('canvas')
cv.width = cv.height = 1
const cx = cv.getContext('2d', { willReadFrequently: true })
const paint = (colors) => {
	cx.fillStyle = '#000'
	cx.fillRect(0, 0, 1, 1)
	for (const c of colors) (cx.fillStyle = c), cx.fillRect(0, 0, 1, 1)
	return [...cx.getImageData(0, 0, 1, 1).data].slice(0, 3)
}
const lum = (rgb) => rgb.map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0)
const tint = (img) => img.match(/(?:rgba?|oklch|oklab|lab|lch|color)\([^)]*\)/)?.[0]
const contrast = (a) => {
	const row = a.closest('.row'), cell = a.closest('.cell'), cs = (e) => getComputedStyle(e)
	const under = [cs(row).backgroundColor, tint(cs(row).backgroundImage), cs(cell).backgroundColor, tint(cs(cell).backgroundImage), cs(a).backgroundColor].filter(Boolean)
	const [x, y] = [lum(paint([...under, cs(a).color])), lum(paint(under))]
	return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

try {
	await customElements.whenDefined('sb-data-table')

	// Hue values: whole degrees mod 360, anything but a finite number ignored, tone first.
	{
		const hues = [0, 360, -30, 359.6, 12.4, 725, '120', null, true, [5], { h: 1 }]
		const el = await make({ columns: [{ key: 'a' }], rows: [...hues.map((hue, i) => ({ id: i, a: { value: 'v' + i, hue } })), { id: 'tone', a: { value: 't', hue: 200, tone: 'danger' } }] })
		const as = $$(el, '.row a')
		check('data-hue', as.map((a) => a.getAttribute('data-hue')), ['0', '0', '330', '0', '12', '5', null, null, null, null, null, null])
		check('tone wins', [as.at(-1).dataset.tone, as.at(-1).hasAttribute('data-hue')], ['danger', false])
		check('parts: a hue is a badge', as.slice(0, 2).map((a) => a.getAttribute('part')), ['text badge', 'text badge'])
		check('a hue badge has the badge padding', getComputedStyle(as[0]).paddingInlineStart !== '0px', true)
		const bg = (a) => getComputedStyle(a).backgroundColor
		check('hue 0 and 360 look the same, 12 differs', [bg(as[0]) === bg(as[1]), bg(as[0]) !== bg(as[4])], [true, true])
		check('no hue: no fill', bg(as[6]), 'rgba(0, 0, 0, 0)')
		el.parentElement.remove()
	}

	// Contrast at every 15 degrees.
	const hues = [...Array(24).keys()].map((i) => i * 15)
	const columns = [{ key: 'name', label: 'Name' }, { key: 'link', label: 'Link' }, { key: 'icon', label: 'Icon' }]
	const data = hues.map((h) => ({ id: 'h' + h, name: { value: 'Hue ' + h, hue: h }, link: { value: 'Link ' + h, hue: h, href: '#h' + h }, icon: { value: 'Icon ' + h, hue: h, symbol: 'i-user' } }))
	for (const theme of ['deep-space', 'daylight']) {
		const el = await make({ columns, rows: data, selection: 'multiple' }, { theme, icons: sprite })
		const scheme = getComputedStyle($(el, '.row a')).colorScheme
		check(theme + ': colour scheme', scheme, theme === 'daylight' ? 'light' : 'dark')
		const all = () => $$(el, '.row a[data-hue]')
		const low = () => {
			const got = all().map((a) => [a.textContent, contrast(a)])
			return got.filter(([, c]) => c < 4.5).map(([n, c]) => n + ': ' + c.toFixed(2))
		}
		check(theme + ': plain, every hue at least 4.5:1', low(), [])
		const link = $$(el, '.row a[href]')[0]
		check(theme + ': a linked badge takes the badge colour, underlined', [getComputedStyle(link).color === getComputedStyle($(el, '.row a[data-hue]')).color, getComputedStyle(link).textDecorationLine], [true, 'underline'])
		const failed = []
		for (const row of $$(el, '.row')) {
			row.scrollIntoView({ block: 'center' })
			await frame()
			const r = rect(row)
			await mouse(r.left + 4, r.top + r.height / 2)
			await frame()
			if (!row.matches(':hover')) failed.push('not hovered: ' + row.dataset.r)
			for (const a of row.querySelectorAll('a[data-hue]')) { const c = contrast(a); if (c < 4.5) failed.push(a.textContent + ': ' + c.toFixed(2)) }
		}
		check(theme + ': hovered, every hue at least 4.5:1', failed, [])
		await mouse(1400, 990)
		el.selected = data.map((r) => r.id)
		await frame()
		check(theme + ': rows are selected', $$(el, '.row[aria-selected="true"]').length, data.length)
		check(theme + ': selected, every hue at least 4.5:1', low(), [])
		el.parentElement.style.setProperty('--sb-hue-l', '0.6')
		check(theme + ': the page\'s --sb-hue-l sets the text lightness', getComputedStyle($(el, '.row a[data-hue]')).color.startsWith('oklch(0.6 '), true)
		el.parentElement.style.removeProperty('--sb-hue-l')
		$(el, '.grid').scrollToIndex(0)
		await frame()
		await shot('data-table-hues-' + theme, $(el, '.grid'))
		el.parentElement.remove()
	}

	// Forced colours: no fill, a CanvasText border, the icon in the text's colour.
	{
		const el = await make({ columns, rows: data.slice(0, 3) }, { icons: sprite })
		await cdp({ method: 'Emulation.setEmulatedMedia', params: { features: [{ name: 'forced-colors', value: 'active' }] } })
		await frame()
		const sys = (c) => { const d = document.createElement('div'); d.style.color = c; document.body.append(d); const v = getComputedStyle(d).color; d.remove(); return v }
		check('forced colours are on', matchMedia('(forced-colors: active)').matches, true)
		const as = $$(el, '.row a[data-hue]')
		check('forced colours: badges have no fill and a CanvasText border', [...new Set(as.map((a) => [/, 0\)$/.test(getComputedStyle(a).backgroundColor), getComputedStyle(a).borderTopColor].join(' ')))], ['true ' + sys('CanvasText')])
		const icon = $(el, '.row .icon')
		check('forced colours: the icon is filled with the text colour', getComputedStyle(icon).fill, getComputedStyle(icon.closest('a')).color)
		await shot('data-table-hues-forced', $(el, '.grid'))
		await cdp({ method: 'Emulation.setEmulatedMedia', params: { features: [] } })
		el.parentElement.remove()
	}

	// Symbols: resolved from the icons slot, refused ids dropped, labelled, copied again on a change.
	{
		const syms = ['i-user', 'bad id', '#i-user', '../x#i-user', 'i-missing', 42, '']
		const el = await make({ columns: [{ key: 'a', label: 'A', resizable: true }], resizable: '', rows: [...syms.map((symbol, i) => ({ id: i, a: { value: 'v' + i, symbol, symbolLabel: 'Person' } })), { id: 'plain', a: { value: 'no icon' } }] }, { icons: sprite })
		await frame()
		const icons = $$(el, '.row .icon'), uses = icons.map((i) => i.querySelector('use'))
		const SVG = 'http://www.w3.org/2000/svg'
		check('the icon is SVG', [icons[0].namespaceURI, uses[0].namespaceURI], [SVG, SVG])
		check('href only for a bare id', uses.map((u) => u.getAttribute('href')), ['#i-user', null, null, null, '#i-missing', null, null, null])
		check('shown only with an href', icons.map((i) => getComputedStyle(i).display !== 'none'), [true, false, false, false, true, false, false, false])
		// The symbol's 16-unit square drawn in the 1em icon.
		const em = parseFloat(getComputedStyle(icons[0]).fontSize)
		const box = (u) => { const b = u.getBBox(); return [b.width, b.height].map((x) => Math.round((x * 16) / em)) }
		check('the symbol resolves inside the shadow root', box(uses[0]), [16, 16])
		check('a missing symbol draws nothing', box(uses[4]), [0, 0])
		check('the icon is 1em', [rect(icons[0]).width, rect(icons[0]).height], [em, em])
		check('the label is in the text, only with an icon', $$(el, '.row a').map(texts), ['Person v0', 'v1', 'v2', 'v3', 'Person v4', 'v5', 'v6', 'no icon'])
		const vh = $(el, '.row .vh')
		check('the label is visually hidden', [rect(vh).width <= 1, getComputedStyle(vh).clipPath], [true, 'inset(50%)'])
		const light = el.querySelector('[slot="icons"]')
		check('the sprite in the page is not rendered', [light.checkVisibility(), rect(light).width], [false, 0])
		await shot('data-table-icons', $(el, '.grid'))
		light.querySelector('#i-user rect').setAttribute('width', '4')
		await frame()
		check('a changed symbol is copied again', box(uses[0]), [4, 16])
		light.remove()
		await frame()
		check('a removed sprite takes its symbols along', box(uses[0]), [0, 0])
		el.insertAdjacentHTML('beforeend', sprite)
		await frame()
		check('a new sprite is copied in', box(uses[0]), [16, 16])
		// Fit: the icon, the badge padding and the text fit without an ellipsis.
		el.setAttribute('rows', JSON.stringify([{ id: 1, a: { value: 'A long person name here', hue: 120, symbol: 'i-user' } }, { id: 2, a: 'x' }]))
		el.setAttribute('widths', JSON.stringify({ a: 60 }))
		await frame()
		const cell = $(el, '.row .cell')
		check('narrow: clipped', cell.scrollWidth > cell.clientWidth, true)
		$(el, '.grip').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, composed: true }))
		await frame()
		check('fit: the cell shows it all', [cell.scrollWidth <= cell.clientWidth, cell.clientWidth < 400], [true, true])
		el.parentElement.remove()
	}

	// Keys don't leak: rows are reused by position, so a cell without a hue,
	// symbol or label must not keep the previous row's after a sort.
	{
		const el = await make({ columns: [{ key: 'name', label: 'Name', sortable: true }, { key: 'v', label: 'V' }], rows: [
			{ id: 1, name: 'b', v: { value: 'one', hue: 120, symbol: 'i-user', symbolLabel: 'Person' } },
			{ id: 2, name: 'a', v: { text: 'two' } },
		] }, { icons: sprite })
		const dump = () => $$(el, '.row').map((r) => { const a = r.querySelector('[data-c="1"] a'); return [texts(a), a.getAttribute('data-hue') || '', a.querySelector('use').getAttribute('href') || ''].join('|') })
		check('leak: before', dump(), ['Person one|120|#i-user', 'two||'])
		$(el, '.th button').click()
		await settle(250)
		check('leak: after a sort', dump(), ['two||', 'Person one|120|#i-user'])
		el.parentElement.remove()
	}
	check('no page errors', errors, [])
} catch (e) { rows.push({ step: 'script', error: String(e?.stack || e) }) }
await report()
`
