// The upload engine, loaded when the first file arrives: a tus 1.0 client
// (https://tus.io/protocols/resumable-upload), shrinking and folder reading.

export type Source = { file: File; path: string }

export const walk = async (entries: (FileSystemEntry | File)[], folders: boolean): Promise<Source[]> => {
	const out: Source[] = []
	const visit = async (e: FileSystemEntry | File): Promise<void> => {
		if (e instanceof File) return void out.push({ file: e, path: '' })
		if (e.isFile) {
			const file = await new Promise<File>((ok, no) => (e as FileSystemFileEntry).file(ok, no))
			const path = e.fullPath.replace(/^\//, '')
			return void out.push({ file, path: path.includes('/') ? path : '' })
		}
		if (!folders) return
		const reader = (e as FileSystemDirectoryEntry).createReader()
		// readEntries hands out at most 100 at a time.
		for (;;) {
			const some = await new Promise<FileSystemEntry[]>((ok, no) => reader.readEntries(ok, no))
			if (!some.length) return
			for (const s of some) await visit(s)
		}
	}
	for (const e of entries) await visit(e).catch(() => {})
	return out
}

const scaled = (bmp: ImageBitmap, side: number) => {
	const k = Math.min(1, side / Math.max(bmp.width, bmp.height))
	const c = document.createElement('canvas')
	c.width = Math.max(1, Math.round(bmp.width * k))
	c.height = Math.max(1, Math.round(bmp.height * k))
	const g = c.getContext('2d')!
	g.imageSmoothingQuality = 'high'
	g.drawImage(bmp, 0, 0, c.width, c.height)
	return c
}

export const preview = async (file: Blob, side = 320): Promise<ImageBitmap | null> => {
	if (!file.type.startsWith('image/')) return null
	try {
		const full = await createImageBitmap(file)
		const small = await createImageBitmap(scaled(full, side))
		full.close()
		return small
	} catch {
		return null // an SVG without a size, HEIC in Chrome, a broken file
	}
}

// Always re-encodes, small images too, so the camera's metadata (the place, the
// device) never leaves the browser.
export const shrink = async (file: File, side: number): Promise<File> => {
	if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file
	const full = await createImageBitmap(file)
	const canvas = scaled(full, side)
	full.close()
	const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, file.type, 0.85))
	if (!blob) throw new Error('encode')
	// Safari writes PNG for a type it can't encode.
	const name = blob.type === file.type ? file.name : file.name.replace(/\.\w+$/, '') + '.png'
	return new File([blob], name, { type: blob.type, lastModified: file.lastModified })
}

export type Job = {
	endpoint: string
	file: File
	path: string
	chunk: number // bytes per request, 0: the rest in one
	headers: Record<string, string>
	progress: (sent: number) => void
	waiting: (on: boolean) => void // offline, or between two tries
}
export type Upload = { done: Promise<string>; stop: () => void; cancel: () => void }

const b64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)))

// Where an unfinished upload is, so picking the same file after a reload goes on.
const keyOf = ({ endpoint, file, path }: Job) => ['sb-upload', endpoint, path || file.name, file.type, file.size, file.lastModified].join('|')
const memory = (key: string, url?: string | null): string | null => {
	try {
		if (url === undefined) return localStorage.getItem(key)
		url === null ? localStorage.removeItem(key) : localStorage.setItem(key, url)
	} catch {}
	return null
}

class Refused extends Error {}
const waits = [500, 1000, 2000, 4000, 8000]

// Uploads one file, from wherever the server is. done gives the upload's URL;
// it rejects with an AbortError after stop() or cancel().
export const upload = (job: Job): Upload => {
	const base = new URL(job.endpoint, document.baseURI)
	const key = keyOf(job)
	const size = job.file.size
	const gone = new AbortController()
	let url = memory(key)
	let xhr: XMLHttpRequest | null = null

	// XMLHttpRequest, since fetch reports no upload progress.
	const send = (method: string, to: string, headers: Record<string, string>, body: Blob | null = null, onProgress?: (n: number) => void) =>
		new Promise<XMLHttpRequest>((ok, no) => {
			gone.signal.throwIfAborted()
			const x = (xhr = new XMLHttpRequest())
			x.open(method, to)
			for (const [k, v] of Object.entries({ 'Tus-Resumable': '1.0.0', ...job.headers, ...headers })) x.setRequestHeader(k, v)
			if (onProgress) x.upload.onprogress = (e) => onProgress(e.loaded)
			x.onload = () => ok(x)
			x.onerror = () => no(new Error('network'))
			x.onabort = () => no(gone.signal.reason ?? new Error('aborted'))
			x.send(body)
		})
	const check = (x: XMLHttpRequest) => {
		if (x.status >= 200 && x.status < 300) return x
		// 409: another offset, 423: the last request still holds the upload, 429: slower.
		throw [409, 423, 429].includes(x.status) || x.status >= 500 ? new Error(String(x.status)) : new Refused(String(x.status))
	}
	const offsetOf = (x: XMLHttpRequest) => {
		const n = Number(x.getResponseHeader('Upload-Offset') ?? NaN)
		if (!(n >= 0 && n <= size)) throw new Refused('offset')
		return n
	}
	const create = async () => {
		const meta = [`filename ${b64(job.file.name)}`, `filetype ${b64(job.file.type)}`]
		if (job.path) meta.push(`relativePath ${b64(job.path)}`)
		const x = check(await send('POST', base.href, { 'Upload-Length': String(size), 'Upload-Metadata': meta.join() }))
		const at = x.getResponseHeader('Location')
		if (!at) throw new Refused('location')
		memory(key, (url = new URL(at, base).href))
	}
	const locate = async () => {
		if (url) {
			const x = await send('HEAD', url, {})
			if (![403, 404, 410].includes(x.status)) return offsetOf(check(x))
			memory(key, (url = null)) // the server forgot it
		}
		await create()
		return 0
	}
	const pause = (ms: number) =>
		new Promise<void>((ok, no) => {
			const end = () => (clearTimeout(t), removeEventListener('online', end), gone.signal.removeEventListener('abort', end), gone.signal.aborted ? no(gone.signal.reason) : ok())
			const t = navigator.onLine ? setTimeout(end, ms) : undefined
			addEventListener('online', end)
			gone.signal.addEventListener('abort', end)
		})

	const run = async () => {
		for (let tries = 0; ; ) {
			try {
				let at = await locate()
				job.waiting(false)
				job.progress(at)
				while (at < size) {
					const end = job.chunk ? Math.min(size, at + job.chunk) : size
					const from = at
					const x = check(await send('PATCH', url!, { 'Upload-Offset': String(from), 'Content-Type': 'application/offset+octet-stream' }, job.file.slice(from, end), (n) => job.progress(Math.min(end, from + n))))
					at = offsetOf(x)
					if (at <= from) throw new Refused('no progress')
					tries = 0
					job.progress(at)
				}
				memory(key, null)
				return url!
			} catch (e) {
				if (gone.signal.aborted || e instanceof Refused || tries >= waits.length) throw e
				job.waiting(true)
				await pause(waits[tries]!)
				// Being offline costs no try.
				if (navigator.onLine) tries++
			}
		}
	}
	const stop = () => (gone.abort(), xhr?.abort())
	return {
		done: run(),
		stop,
		cancel: () => {
			stop()
			memory(key, null)
			// Best effort: a server without the termination extension expires it.
			if (url) fetch(url, { method: 'DELETE', headers: { 'Tus-Resumable': '1.0.0', ...job.headers }, keepalive: true }).catch(() => {})
		},
	}
}
