package app_test

import "testing"

// TestStatusLightShapes checks that sb-toast's and sb-alert's status lights tell the status
// without colour (WCAG 1.4.1): every variant has its own shape, pixel at --sb-notch: 1 and smooth
// at 0, the same in both components; each light is the parts light and light-<variant>, which a
// page can restyle; and in forced colours the shapes stay, drawn in CanvasText.
// STARBASE_SHOTS=<dir> saves screenshots in both themes, at both notches, and in forced colours.
func TestStatusLightShapes(t *testing.T) {
	copyRows(t, probeCDP(t, "/", statusLightJS))
}

const statusLightJS = `
const rows = []
const check = (step, got, want) => rows.push({ step, got: JSON.stringify(got), want: JSON.stringify(want) })
const settle = (ms = 80) => new Promise((r) => setTimeout(r, ms))
const cdp = async (...cmds) => {
	const r = await fetch('/__probe/cdp', { method: 'POST', body: JSON.stringify(cmds) })
	if (!r.ok) throw new Error('cdp: ' + (await r.text()))
	return r.json()
}
const group = async (name, fn) => {
	try {
		await fn()
	} catch (e) {
		rows.push({ step: name, error: String(e?.stack || e) })
	}
}
const shot = (name, el, pad = 12) => { const r = el.getBoundingClientRect(); return cdp({ method: 'shot', params: { name, clip: { x: r.left + scrollX - pad, y: r.top + scrollY - pad, width: r.width + 2 * pad, height: r.height + 2 * pad } } }) }
await Promise.all(['sb-toast', 'sb-alert'].map((t) => customElements.whenDefined(t)))
const stage = document.createElement('div')
stage.style.cssText = 'position: relative; z-index: 10; padding: 24px; background: var(--sb-bg); color: var(--sb-text-1); display: grid; grid-template-columns: 22rem 22rem; gap: 24px'
document.body.prepend(stage)
scrollTo(0, 0)
const toasts = [['info', 'Synced'], ['ok', 'Docked'], ['warn', 'Low fuel'], ['danger', 'Hull breach']].map(([variant, title]) => ({ id: variant, variant, title, text: 'Bay 4.' }))
stage.innerHTML = '<sb-toast placement="inline" duration="0" max="4"></sb-toast><div style="display: grid; gap: 8px">' +
	[['info', 'Synced'], ['success', 'Docked'], ['warning', 'Low fuel'], ['danger', 'Hull breach']].map(([v, h]) => '<sb-alert variant="' + v + '" heading="' + h + '">Bay 4.</sb-alert>').join('') + '</div>'
const toast = stage.querySelector('sb-toast')
toast.setAttribute('toasts', JSON.stringify(toasts))
const alerts = [...stage.querySelectorAll('sb-alert')]
const until = async (fn) => { for (let i = 0; i < 100 && !fn(); i++) await settle(30) }
await until(() => toast.shadowRoot?.querySelectorAll('.light').length === 4 && alerts.every((a) => a.shadowRoot?.querySelector('.light')))
await settle(200)
// Toast lights in the variants' order (the stack is oldest first), then the alerts' lights.
const toastLights = () => [...toast.shadowRoot.querySelectorAll('.light')]
const alertLights = () => alerts.map((a) => a.shadowRoot.querySelector('.light'))
const clips = (els) => els.map((e) => getComputedStyle(e).clipPath)
const notch = async (n) => {
	document.documentElement.style.setProperty('--sb-notch', n)
	await settle(150)
}

await group('shapes', async () => {
	const seen = {}
	for (const n of ['1', '0']) {
		await notch(n)
		const t = clips(toastLights()), a = clips(alertLights())
		seen[n] = t
		check('notch ' + n + ': four distinct shapes on the toasts', new Set(t).size, 4)
		check('notch ' + n + ': the alerts have the same shapes', a, t)
		check('notch ' + n + ': check, "!" and cross are polygons', t.slice(1).every((c) => c.startsWith('polygon(')), true)
		check('notch ' + n + ': every light is 14px square', toastLights().concat(alertLights()).map((e) => [e.offsetWidth, e.offsetHeight]).every(([w, h]) => w === 14 && h === 14), true)
	}
	check('the glyphs are pixel shapes at 1 and smooth ones at 0', [1, 2, 3].map((i) => seen['1'][i] !== seen['0'][i]), [true, true, true])
	check('notch 1: the info light is a notched square', /^polygon\(2px 0px,.*content-box$/.test(seen['1'][0]), true)
	check('notch 0: the info light is a dot, not clipped', [seen['0'][0], getComputedStyle(toastLights()[0]).borderRadius, getComputedStyle(alertLights()[0]).borderRadius], ['none', '7px', '7px'])
	await notch('1')
})

await group('parts', async () => {
	const want = ['info', 'ok', 'warn', 'danger'].map((v) => 'light light-' + v)
	check('the toasts\' light parts', toastLights().map((e) => e.getAttribute('part')), want)
	check('the alerts\' light parts', alertLights().map((e) => e.getAttribute('part')), ['info', 'success', 'warning', 'danger'].map((v) => 'light light-' + v))
	const style = document.createElement('style')
	style.textContent = 'sb-toast::part(light-danger), sb-alert::part(light-danger) { background: rgb(1, 2, 3); }'
	document.head.append(style)
	await settle(150)
	const bg = (e) => getComputedStyle(e).backgroundColor
	check('::part(light-danger) restyles the danger lights alone', [toastLights().map(bg).map((c) => c === 'rgb(1, 2, 3)'), alertLights().map(bg).map((c) => c === 'rgb(1, 2, 3)')], [[false, false, false, true], [false, false, false, true]])
	style.remove()
	await settle(150)
})

await group('screenshots', async () => {
	// Also at four times the size, to see the pixels.
	for (const zoom of [1, 4]) {
		stage.style.zoom = zoom
		for (const theme of ['deep-space', 'daylight']) {
			document.documentElement.dataset.sbTheme = theme
			for (const n of ['1', '0']) {
				await notch(n)
				await shot('status-lights-' + theme + '-notch' + n + '-x' + zoom, stage)
			}
		}
	}
	stage.style.zoom = ''
	delete document.documentElement.dataset.sbTheme
	await notch('1')
})

await group('forced colours', async () => {
	const before = clips(toastLights())
	await cdp({ method: 'Emulation.setEmulatedMedia', params: { features: [{ name: 'forced-colors', value: 'active' }] } })
	await settle(200)
	check('forced colours are on', matchMedia('(forced-colors: active)').matches, true)
	const probe = document.createElement('span')
	probe.style.color = 'CanvasText'
	document.body.append(probe)
	const ink = getComputedStyle(probe).color
	probe.remove()
	const all = toastLights().concat(alertLights())
	check('forced colours: every light is drawn in CanvasText', all.map((e) => getComputedStyle(e).backgroundColor === ink), all.map(() => true))
	check('forced colours: the shapes stay', clips(toastLights()), before)
	await shot('status-lights-forced-colors', stage)
	await cdp({ method: 'Emulation.setEmulatedMedia', params: { features: [] } })
})
document.documentElement.style.removeProperty('--sb-notch')
await fetch('/__probe/result', { method: 'POST', body: JSON.stringify(rows) })
`
