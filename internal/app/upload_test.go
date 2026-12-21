package app_test

import (
	"io"
	"net/http"
	"strconv"
	"sync"
	"testing"
)

// TestUpload drives sb-upload in Chrome against the demo's tus endpoint and,
// for what that one never does, a server here that drops, refuses and holds
// requests: chunks, resuming at the server's offset, pause, retry, refusals,
// shrinking without metadata, the server's list, reordering and forms.
func TestUpload(t *testing.T) {
	srv := &flakyTus{ups: map[string][]byte{}}
	copyRows(t, probeBundle(t, "/", pdPrelude+uploadJS, map[string]http.HandlerFunc{
		"/__test/tus": srv.create, "/__test/tus/a": srv.part, "/__test/tus/b": srv.part, "/__test/tus/c": srv.part,
		"/__test/tus/d": srv.part, "/__test/tus/e": srv.part, "/__test/tus/f": srv.part, "/__test/log": srv.log,
	}))
}

// flakyTus keeps uploads a, b, c…: by the X-Test header it drops the second
// chunk's connection once (drop), refuses the chunks (refuse) or answers them
// only after /__test/log?release (hold).
type flakyTus struct {
	mu      sync.Mutex
	n       int
	ups     map[string][]byte
	calls   []string
	dropped bool
	release chan struct{}
}

func (f *flakyTus) create(w http.ResponseWriter, r *http.Request) {
	f.mu.Lock()
	defer f.mu.Unlock()
	id := string(rune('a' + f.n))
	f.n++
	f.ups[id] = nil
	f.calls = append(f.calls, "POST "+r.Header.Get("Upload-Length")+" "+r.Header.Get("Upload-Metadata"))
	w.Header().Set("Location", "tus/"+id) // relative, as tus allows
	w.WriteHeader(http.StatusCreated)
}

func (f *flakyTus) part(w http.ResponseWriter, r *http.Request) {
	id := r.URL.Path[len("/__test/tus/"):]
	body, _ := io.ReadAll(r.Body)
	mode := r.Header.Get("X-Test")
	f.mu.Lock()
	defer f.mu.Unlock()
	f.calls = append(f.calls, r.Method+" "+id+" "+r.Header.Get("Upload-Offset"))
	if r.Method == "PATCH" {
		switch {
		case r.Header.Get("Upload-Offset") != strconv.Itoa(len(f.ups[id])):
			w.WriteHeader(http.StatusConflict)
			return
		case mode == "refuse":
			w.WriteHeader(http.StatusForbidden)
			return
		case mode == "drop" && len(f.ups[id]) > 0 && !f.dropped:
			f.dropped = true
			f.ups[id] = append(f.ups[id], body[:10]...) // half of it arrived
			panic(http.ErrAbortHandler)
		case mode == "hold" && len(f.ups[id]) > 0:
			f.mu.Unlock()
			<-r.Context().Done()
			f.mu.Lock()
			return
		}
		f.ups[id] = append(f.ups[id], body...)
	}
	w.Header().Set("Upload-Offset", strconv.Itoa(len(f.ups[id])))
	w.WriteHeader(http.StatusNoContent)
}

func (f *flakyTus) log(w http.ResponseWriter, r *http.Request) {
	f.mu.Lock()
	defer f.mu.Unlock()
	if id := r.URL.Query().Get("id"); id != "" {
		w.Write(f.ups[id])
		return
	}
	for _, c := range f.calls {
		io.WriteString(w, c+"\n")
	}
	f.calls = nil
}

const uploadJS = `
try {
	localStorage.clear()
	const wait = (fn) => until(fn, 5000)
	await customElements.whenDefined('sb-upload')
	const box = document.createElement('div')
	document.body.append(box)
	const make = async (attrs, parent = box) => {
		const el = document.createElement('sb-upload')
		for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
		el.log = []
		for (const n of ['sb-upload', 'sb-remove', 'sb-move', 'sb-reject']) el.addEventListener(n, (e) => el.log.push([n, e.detail]))
		parent.append(el)
		await settle()
		return el
	}
	const q = (el, s) => [...el.shadowRoot.querySelectorAll(s)]
	const pick = (el, ...files) => {
		const dt = new DataTransfer()
		for (const f of files) dt.items.add(f)
		const input = q(el, 'input')[0]
		input.files = dt.files
		input.dispatchEvent(new Event('change', { bubbles: true }))
	}
	const text = (name, n, type = 'text/plain') => new File([Array.from({ length: n }, (_, i) => String.fromCharCode(97 + (i % 26))).join('')], name, { type, lastModified: 1 })
	const phases = (el) => q(el, '.file').map((t) => t.dataset.phase)
	const log = (id = '') => fetch('/__test/log?id=' + id).then((r) => r.text())
	const act = (el, i, kind) => q(el, '.file')[i].querySelector('.' + kind).click()

	// The demo endpoint.
	const demo = await make({ endpoint: '/demo/upload', name: 'files', multiple: '', 'chunk-size': '100000' })
	pick(demo, text('one.txt', 250000), text('two.txt', 0))
	await wait(() => phases(demo).every((p) => p === 'stored'))
	check('the demo endpoint stores two files', phases(demo), ['stored', 'stored'])
	check('and each emits sb-upload', demo.log.map(([n, d]) => [n, d.name, d.id.length > 10, d.url.endsWith(d.id)]), [['sb-upload', 'files', true, true], ['sb-upload', 'files', true, true]])
	check('value is their ids', demo.value.length, 2)
	demo.remove()

	// Chunks, and a connection that drops in the second one.
	const el = await make({ endpoint: '/__test/tus', multiple: '', name: 'f', 'chunk-size': '40', headers: '{"X-Test":"drop"}' })
	pick(el, text('ä.txt', 100))
	await wait(() => phases(el)[0] === 'stored')
	// Chrome may repeat the request itself on a reset connection; the server answers that with 409.
	check('a dropped chunk goes on at the server\'s offset', [...new Set((await log()).trim().split('\n'))], ['POST 100 filename w6QudHh0,filetype dGV4dC9wbGFpbg==', 'PATCH a 0', 'PATCH a 40', 'HEAD a ', 'PATCH a 50', 'PATCH a 90'])
	check('and the bytes are the file\'s', await log('a'), await text('x', 100).text())

	// Pause and resume.
	const held = await make({ endpoint: '/__test/tus', multiple: '', 'chunk-size': '40', headers: '{"X-Test":"hold"}' })
	pick(held, text('b.txt', 100))
	await wait(() => q(held, '.bar')[0]?.getAttribute('aria-valuenow') >= 40)
	check(':state(uploading) while it runs', [held.matches(':state(uploading)'), held.uploading], [true, true])
	act(held, 0, 'pause')
	await settle()
	check('pause stops it', phases(held), ['paused'])
	check('the button now resumes', q(held, '.pause')[0].getAttribute('aria-label'), 'Resume b.txt')
	held.setAttribute('headers', '{}')
	act(held, 0, 'pause')
	await wait(() => phases(held)[0] === 'stored')
	check('resume finishes the same upload', [phases(held)[0], await log('b')], ['stored', await text('x', 100).text()])

	// A reload: the same file goes on where the upload was.
	const one = await make({ endpoint: '/__test/tus', 'chunk-size': '40', headers: '{"X-Test":"hold"}' })
	pick(one, text('c.txt', 100))
	await wait(() => q(one, '.bar')[0]?.getAttribute('aria-valuenow') >= 40)
	one.remove()
	await settle()
	await log()
	const again = await make({ endpoint: '/__test/tus', 'chunk-size': '40' })
	pick(again, text('c.txt', 100))
	await wait(() => phases(again)[0] === 'stored')
	check('the same file after a reload goes on', (await log()).trim().split('\n'), ['HEAD c ', 'PATCH c 40', 'PATCH c 80'])

	// A refusal fails at once; the retry button starts over.
	const bad = await make({ endpoint: '/__test/tus', headers: '{"X-Test":"refuse"}' })
	pick(bad, text('d.txt', 10))
	await wait(() => phases(bad)[0] === 'failed')
	check('a refused upload fails', [phases(bad)[0], q(bad, '.meta')[0].textContent], ['failed', 'Upload failed'])
	bad.setAttribute('headers', '{}')
	act(bad, 0, 'pause')
	await wait(() => phases(bad)[0] === 'stored')
	check('and can be tried again', phases(bad), ['stored'])

	// Refused before the upload.
	const strict = await make({ endpoint: '/demo/upload', multiple: '', manual: '', accept: 'image/*,.pdf', 'max-size': '50', 'max-files': '2' })
	pick(strict, text('a.txt', 5), text('b.PDF', 5, 'application/pdf'), text('c.pdf', 60), text('d.pdf', 5), text('e.pdf', 6))
	await settle()
	check('accept, max-size and max-files refuse', strict.log.map(([, d]) => [d.file, d.reason]), [['a.txt', 'type'], ['c.pdf', 'size'], ['e.pdf', 'count']])
	check('with a line each', q(strict, '.errors li').map((l) => l.textContent), ['a.txt is not an allowed type', 'c.pdf is larger than 50 bytes', 'Only 2 files fit, e.pdf was left out'])
	check('manual holds the files', phases(strict), ['queued', 'queued'])
	strict.start()
	await wait(() => phases(strict).every((p) => p === 'stored'))
	check('until start()', phases(strict), ['stored', 'stored'])

	// Shrinking.
	const canvas = Object.assign(document.createElement('canvas'), { width: 800, height: 400 })
	canvas.getContext('2d').fillRect(0, 0, 400, 400)
	const jpeg = new Uint8Array(await (await new Promise((ok) => canvas.toBlob(ok, 'image/jpeg'))).arrayBuffer())
	const secret = new TextEncoder().encode('Exif\0\0GPS-SECRET')
	const tagged = new File([jpeg.slice(0, 2), new Uint8Array([0xff, 0xe1, 0, secret.length + 2]), secret, jpeg.slice(2)], 'photo.jpg', { type: 'image/jpeg' })
	const small = await make({ endpoint: '/__test/tus', shrink: '200' })
	pick(small, tagged)
	await wait(() => phases(small)[0] === 'stored')
	const sent = await (await fetch('/__test/log?id=e')).blob()
	const bmp = await createImageBitmap(sent)
	check('shrink scales the image', [bmp.width, bmp.height], [200, 100])
	check('and drops its metadata', [(await tagged.text()).includes('GPS-SECRET'), (await sent.text()).includes('GPS-SECRET')], [true, false])
	check('an image has a preview', q(small, 'canvas.thumb').length, 1)

	// The server's list.
	const files = (...ids) => JSON.stringify(ids.map((id) => ({ id, name: id + '.txt', size: 1000 })))
	const names = (el) => q(el, '.name').map((n) => n.textContent)
	const form = document.createElement('form')
	box.append(form)
	const list = await make({ name: 'docs', multiple: '', reorder: '', value: files('x', 'y', 'z') }, form)
	check('value lists the stored files', names(list), ['x.txt', 'y.txt', 'z.txt'])
	check('the form gets their ids', new FormData(form).getAll('docs'), ['x', 'y', 'z'])
	act(list, 1, 'remove')
	await settle()
	check('remove asks the server', list.log, [['sb-remove', { name: 'docs', id: 'y' }]])
	check('and is pending until then', [names(list), list.matches(':state(pending)'), new FormData(form).getAll('docs')], [['x.txt', 'y.txt', 'z.txt'], true, ['x', 'z']])
	list.setAttribute('rev', '1')
	await settle()
	check('a new rev brings it back', [list.matches(':state(pending)'), q(list, '.leaving').length], [false, 0])
	const second = q(list, '.file')[1]
	list.setAttribute('value', files('x', 'y', 'w'))
	await settle()
	check('a new value wins', names(list), ['x.txt', 'y.txt', 'w.txt'])
	check('and keeps the tiles of the files that stay', q(list, '.file')[1] === second, true)

	list.log.length = 0
	const handle = q(list, '.move')[0]
	handle.focus()
	press(handle, 'ArrowDown')
	await settle()
	check('an arrow key moves a file', [names(list), list.log], [['y.txt', 'x.txt', 'w.txt'], [['sb-move', { name: 'docs', id: 'x', before: 'w' }]]])
	check('the handle keeps the focus', list.shadowRoot.activeElement === handle, true)
	check('the move is announced', q(list, '.sr')[0].textContent, 'x.txt is now number 2 of 3')
	check('and pending', list.matches(':state(pending)'), true)
	list.revert()
	await settle()
	check('revert() undoes it', [names(list), list.matches(':state(pending)')], [['x.txt', 'y.txt', 'w.txt'], false])
	list.log.length = 0
	const grip = q(list, '.move')[2]
	grip.setPointerCapture = () => {}
	pointer(grip, 'pointerdown', center(grip))
	pointer(grip, 'pointermove', center(q(list, '.file')[0]))
	pointer(grip, 'pointerup', center(q(list, '.file')[0]))
	await settle()
	check('dragging moves a file', [names(list), list.log], [['w.txt', 'x.txt', 'y.txt'], [['sb-move', { name: 'docs', id: 'w', before: 'x' }]]])

	// Dropping and pasting.
	const zone = await make({ endpoint: '/demo/upload', multiple: '' })
	const dt = new DataTransfer()
	dt.items.add(text('drop.txt', 10))
	const base = q(zone, '.base')[0]
	base.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }))
	await settle()
	check('dragging over lights the zone', base.classList.contains('over'), true)
	base.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }))
	await wait(() => phases(zone)[0] === 'stored')
	check('a drop uploads', [names(zone), base.classList.contains('over')], [['drop.txt'], false])
	const clip = new DataTransfer()
	clip.items.add(text('paste.txt', 10))
	const paste = () => new ClipboardEvent('paste', { clipboardData: clip, bubbles: true, composed: true, cancelable: true })
	document.body.dispatchEvent(paste())
	await settle()
	check('a paste elsewhere is left alone', names(zone), ['drop.txt'])
	q(zone, '.browse')[0].dispatchEvent(paste())
	await wait(() => phases(zone)[1] === 'stored')
	check('a paste inside uploads', names(zone), ['drop.txt', 'paste.txt'])
	check('no errors', errors, [])
} catch (e) {
	rows.push({ step: 'run', error: String(e?.stack || e) })
}
await fetch('/__probe/result', { method: 'POST', body: JSON.stringify(rows) })
`

// TestUploadInPlayground runs sb-upload in the playground's sandbox: an opaque
// origin without localStorage, whose code is a blob: module.
func TestUploadInPlayground(t *testing.T) {
	copyRows(t, probeBundle(t, "/", pdPrelude+uploadSandboxJS, nil))
}

const uploadSandboxJS = `
try {
	const drive = ` + "`" + `
;(async () => {
	await customElements.whenDefined('sb-upload')
	const el = document.querySelector('sb-upload')
	while (!el.shadowRoot?.querySelector('input')) await new Promise((r) => setTimeout(r, 20))
	const dt = new DataTransfer()
	dt.items.add(new File([new Uint8Array(300000)], 'one.bin'))
	const input = el.shadowRoot.querySelector('input')
	input.files = dt.files
	input.dispatchEvent(new Event('change', { bubbles: true }))
	el.addEventListener('sb-upload', (e) => console.log('stored ' + e.detail.name))
})()` + "`" + `
	const source = await (await fetch('/c/upload/upload.js')).text()
	const frame = document.createElement('iframe')
	frame.setAttribute('sandbox', 'allow-scripts allow-modals')
	frame.src = '/playground/run'
	const said = []
	addEventListener('message', (e) => {
		const m = e.data
		if (e.source !== frame.contentWindow || m?.source !== 'sb-runner') return
		if (m.type === 'ready') e.source.postMessage({ source: 'sb-runner', type: 'run', theme: '', deps: [], base: new URL('/c/upload/', location).href, files: {
			'component.js': source + drive, 'index.html': '<sb-upload endpoint="/demo/upload" chunk-size="200000" name="f"></sb-upload>' } }, '*')
		else said.push(m.type === 'console' ? m.args.join(' ') : m.type === 'error' ? 'error: ' + m.message : m.type)
	})
	document.body.append(frame)
	await until(() => said.some((s) => s.startsWith('stored') || s.startsWith('error')), 15000).catch(() => {})
	check('a file uploads from the sandbox', said.filter((s) => s !== 'done'), ['stored f'])
} catch (e) {
	rows.push({ step: 'run', error: String(e?.stack || e) })
}
await fetch('/__probe/result', { method: 'POST', body: JSON.stringify(rows) })
`

// TestUploadEffects runs every effect through a file's life: dropped, uploaded,
// failed, removed. An effect that ends leaves nothing behind, and a file the
// server had before keeps its plain look.
func TestUploadEffects(t *testing.T) {
	copyRows(t, probeBundle(t, "/", pdPrelude+uploadEffectsJS, nil))
}

const uploadEffectsJS = `
try {
	const wait = (fn) => until(fn, 5000)
	const canvas = Object.assign(document.createElement('canvas'), { width: 200, height: 200 })
	canvas.getContext('2d').fillRect(0, 0, 100, 200)
	const png = await new Promise((ok) => canvas.toBlob(ok))
	for (const effect of ['cargo', 'reveal', 'particles'])
		for (const view of ['list', 'grid', 'single']) {
			const at = effect + ' ' + view + ': '
			const el = document.createElement('sb-upload')
			for (const [k, v] of Object.entries({ effect, view, endpoint: '/demo/upload', multiple: '', 'chunk-size': '20000', value: view === 'single' ? '[]' : '[{"id":"s","name":"server.txt"}]' })) el.setAttribute(k, v)
			document.body.append(el)
			const q = (s) => [...el.shadowRoot.querySelectorAll(s)]
			await wait(() => q('.skin')[0]?.textContent)
			const drop = (...files) => {
				const dataTransfer = new DataTransfer()
				for (const f of files) dataTransfer.items.add(f)
				const at = { dataTransfer, bubbles: true, cancelable: true, clientX: 60, clientY: 60 }
				q('.base')[0].dispatchEvent(new DragEvent('dragover', at))
				q('.base')[0].dispatchEvent(new DragEvent('drop', at))
			}
			const own = () => q('.file').filter((f) => f.querySelector('.name').textContent !== 'server.txt')
			drop(new File([png], 'a.png', { type: 'image/png' }), ...(view === 'single' ? [] : [new File([new Uint8Array(90000)], 'b.zip')]))
			await wait(() => own().length && own().every((f) => f.dataset.phase === 'stored'))
			check(at + 'it draws in each file added', own().every((f) => f.querySelector('.art > [class*="fx-"]')), true)
			check(at + 'over the plain picture', getComputedStyle(own()[0].querySelector('.thumb')).visibility, 'hidden')
			if (view !== 'single') q('.file')[0].querySelector('.remove').click(), check(at + 'not in the server\'s, removed or not', q('.file')[0].querySelector('.art > [class*="fx-"]'), null)
			el.setAttribute('endpoint', '/nowhere')
			drop(new File(['x'], 'c.txt'))
			await wait(() => own().some((f) => f.dataset.phase === 'failed'))
			const n = own().length
			own().at(-1).querySelector('.remove').click()
			await wait(() => own().length === n - 1)
			el.setAttribute('effect', 'none')
			await settle()
			check(at + 'and leaves nothing behind', [q('[class*="fx-"]').length, q('.layer')[0].childElementCount, q('.skin')[0].textContent], [0, 0, ''])
			el.remove()
		}
	check('no errors', errors, [])
} catch (e) {
	rows.push({ step: 'run', error: String(e?.stack || e) })
}
await fetch('/__probe/result', { method: 'POST', body: JSON.stringify(rows) })
`
