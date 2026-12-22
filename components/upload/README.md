---
name: Upload
tag: sb-upload
category: forms
summary: Drop, paste or pick files; they upload in chunks that resume.
author: zweiundeins
tags: [upload, file, drop, tus, image, form]
since: 2026-12-21
preview: |
  <sb-upload prompt-label="Drop cargo here" endpoint="/demo/upload" chunk-size="262144" max-size="16000000" multiple style="inline-size: 17rem"></sb-upload>
usage: |
  <sb-upload endpoint="/files" name="files" label="Attachments" multiple></sb-upload>
playground:
  props:
    chunkSize: {min: 0, max: 524288, step: 65536}
    parallel: {min: 1, max: 10}
    maxFiles: {min: 0, max: 20}
    maxSize: {min: 0, max: 16000000, step: 1000000}
    shrink: {min: 0, max: 4000, step: 100}
  values:
    endpoint: /demo/upload
    chunkSize: 262144
    maxSize: 16000000
    multiple: true
---

A drop zone with a file list. Files start uploading when they are added, in chunks: a lost connection repeats at most one, a paused file goes on where it stopped, and picking the same file after a reload continues the unfinished upload.

The requests follow [tus 1.0](https://tus.io), an open protocol with servers for Go, PHP, Node and others. The demos here really send your files to this site, up to 16 MB each. It counts the bytes and throws them away.

## Examples

### Several files

```html preview
<sb-upload endpoint="/demo/upload" chunk-size="262144" max-size="16000000" max-files="8" label="Flight documents" hint="Up to 8 files, 16 MB each" multiple folders style="max-inline-size: 30rem"></sb-upload>
```

### Photos

`view="grid"` shows cards with large previews. `shrink` re-encodes JPEG, PNG and WebP images in the browser, here to at most 1600 pixels a side.

```html preview
<sb-upload view="grid" endpoint="/demo/upload" chunk-size="262144" accept="image/*" shrink="1600" label="Photos of the landing" multiple camera></sb-upload>
```

### One file

`view="single"` holds one file; a new one replaces it.

```html preview
<sb-upload view="single" endpoint="/demo/upload" chunk-size="262144" max-size="16000000" accept="image/*" label="Mission patch" style="max-inline-size: 26rem"></sb-upload>
```

### Effects

`effect` puts a showpiece on the files added in this page. Its code loads on first use, and the quiet look above needs none of it. Files the server had before keep their plain look.

`effect="cargo"`: an airlock opens under the dragged files, and each one becomes a crate that fills with its pixels and is sealed when it is stored.

```html preview
<sb-upload effect="cargo" view="grid" endpoint="/demo/upload" chunk-size="65536" max-size="16000000" label="Cargo bay" multiple></sb-upload>
```

`effect="reveal"`: the picture starts as a few blocks and gets sharper with each pass of a scan line.

```html preview
<sb-upload effect="reveal" view="grid" endpoint="/demo/upload" chunk-size="65536" max-size="16000000" label="Telescope images" multiple></sb-upload>
```

`effect="particles"`: a dropped file bursts into grains that stream to its tile and settle into the picture as the bytes arrive.

```html preview
<sb-upload effect="particles" view="grid" endpoint="/demo/upload" chunk-size="65536" max-size="16000000" label="Matter stream" multiple></sb-upload>
```

At `--sb-notch: 0` they are smooth instead of pixelated. With reduced motion they show each state without moving.

### Files the server has

`value` is the server's list. With `reorder` each file gets a handle, for the pointer and the arrow keys. In this demo a page signal stands in for the server: it applies each event and hands the list back.

```html preview
<div data-signals:_docs="[{id: 'a1', name: 'Star chart.pdf', size: 2480000}, {id: 'b2', name: 'Crew list.csv', size: 18400}, {id: 'c3', name: 'Reactor log.txt', size: 734000}]">
  <sb-upload endpoint="/demo/upload" chunk-size="262144" max-size="16000000" label="Mission files" multiple reorder style="max-inline-size: 30rem"
    data-attr:value="JSON.stringify($_docs)" data-preserve-attr="value"
    data-on:sb-upload="$_docs = [...$_docs, {id: evt.detail.id, name: evt.detail.file.name, size: evt.detail.file.size}]"
    data-on:sb-remove="$_docs = $_docs.filter((d) => d.id !== evt.detail.id)"
    data-on:sb-move="$_docs = ((all, m) => { const rest = all.filter((d) => d.id !== m.id), at = rest.findIndex((d) => d.id === m.before); rest.splice(at < 0 ? rest.length : at, 0, all.find((d) => d.id === m.id)); return rest })($_docs, evt.detail)"></sb-upload>
</div>
```

## The server

The component needs a tus endpoint with the creation extension; with termination, removing an unfinished file also deletes it there. A finished upload emits `sb-upload` with its `id`, the last part of its URL. Post that as a command, and render the file into `value` under the same `id`:

```html
<sb-upload endpoint="/files" name="files" multiple reorder
  value='[{"id": "a1", "name": "Star chart.pdf", "size": 2480000, "href": "/files/a1"}]'
  data-on:sb-upload="@post('/cmd/files/add', {payload: evt.detail})"
  data-on:sb-remove="@post('/cmd/files/remove', {payload: evt.detail})"
  data-on:sb-move="@post('/cmd/files/move', {payload: evt.detail})"></sb-upload>
```

Check the file on the server when the command arrives: its real size and type, and that the upload belongs to this person. `accept`, `max-size` and `max-files` only save people a wasted upload.

This is the demo's endpoint. It keeps a size and an offset per upload where yours writes the bytes to a file:

```go source=internal/web/demo_upload.go#Server.demoUploadCreate,Server.demoUploadPart
// demoUploadCreate answers a tus creation request with the new upload's URL.
func (s *Server) demoUploadCreate(w http.ResponseWriter, r *http.Request) {
	demoUploadHeaders(w.Header())
	size, err := strconv.ParseInt(r.Header.Get("Upload-Length"), 10, 64)
	if err != nil || size < 0 {
		http.Error(w, "Upload-Length must be the file's size", http.StatusBadRequest)
		return
	}
	if size > demoUploadMax {
		w.WriteHeader(http.StatusRequestEntityTooLarge)
		return
	}
	now := time.Now()
	if !s.uploadLimit.Allow(edge.ClientKey(r), 1, now) {
		w.WriteHeader(http.StatusTooManyRequests)
		return
	}
	id, ok := s.uploads.create(size, now)
	if !ok {
		w.WriteHeader(http.StatusServiceUnavailable)
		return
	}
	w.Header().Set("Location", "/demo/upload/"+id)
	w.WriteHeader(http.StatusCreated)
}

// demoUploadPart is an existing upload: HEAD asks for the offset, PATCH
// continues from it, DELETE gives the upload up.
func (s *Server) demoUploadPart(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	demoUploadHeaders(h)
	h.Set("Cache-Control", "no-store")
	id := r.PathValue("id")
	up := s.uploads.get(id, time.Now())
	if up == nil {
		w.WriteHeader(http.StatusNotFound)
		return
	}
	// A dropped connection's request may still be reading: 423 has the client ask again.
	if !up.mu.TryLock() {
		w.WriteHeader(http.StatusLocked)
		return
	}
	defer up.mu.Unlock()
	switch r.Method {
	case http.MethodHead:
		h.Set("Upload-Offset", strconv.FormatInt(up.offset, 10))
		h.Set("Upload-Length", strconv.FormatInt(up.size, 10))
		w.WriteHeader(http.StatusOK)
	case http.MethodDelete:
		s.uploads.remove(id)
		w.WriteHeader(http.StatusNoContent)
	case http.MethodPatch:
		if r.Header.Get("Content-Type") != "application/offset+octet-stream" {
			w.WriteHeader(http.StatusUnsupportedMediaType)
			return
		}
		if r.Header.Get("Upload-Offset") != strconv.FormatInt(up.offset, 10) {
			w.WriteHeader(http.StatusConflict)
			return
		}
		// What arrived counts even when the connection drops halfway.
		n, err := io.Copy(io.Discard, io.LimitReader(r.Body, up.size-up.offset))
		up.offset += n
		if err != nil {
			status := http.StatusBadRequest
			if edge.TooLarge(err) {
				status = http.StatusRequestEntityTooLarge
			}
			w.WriteHeader(status)
			return
		}
		h.Set("Upload-Offset", strconv.FormatInt(up.offset, 10))
		w.WriteHeader(http.StatusNoContent)
	}
}
```

## With commands

The files in `value` are the server's. A removed file fades and a moved one stays where it was put, with `:state(pending)`, until `value` says the same. `revert()` returns to the server's list, for a command that never reached it. A new `rev`, a number the server bumps with every command it answers for this field, does the same when the server refuses one and sends the same list. `rev` only helps where the server renders the outcome into this element's own frame. A view rendered once for every tab, and an outcome no command records (a rate limit, a failed request, being offline), need `revert()` instead: see [When `rev` is enough](/contribute#when-rev-is-enough).

`pending` is the page's word that a command is on its way: `:state(pending)` and `aria-busy` while the attribute is there. In a region the server morphs, a signal-driven `pending` needs `data-preserve-attr="pending"`.

While files are on their way the element has `:state(uploading)` and its `uploading` property is true.

## Forms

Inside a `<form>`, `sb-upload` submits the id of every stored file under its `name`. Files still uploading are left out, so hold the submit while `uploading` is true. A form reset cancels what the server doesn't list yet. With `manual`, files wait until the page calls `start()`.

## Images

`shrink` removes the metadata of JPEG, PNG and WebP images too, the place a photo was taken among it, since every image is encoded again, small ones included. An animated PNG or WebP becomes its first frame. Other types, HEIC and GIF for example, go up as they are.

## Text and language

Every text is a prop with an English default. `prompt-label` and `browse-label` hold two texts with a `|` between them, for one file and for several. `{file}`, `{percent}`, `{size}`, `{max}`, `{position}` and `{total}` stand for the values it fills in; numbers and sizes follow the element's `lang`.

- `label`: no default. Without it, the host's `aria-label` names the group.
- `hint`: no default.
- The drop zone: `prompt-label`, `browse-label`, `folder-label`, `camera-label`.
- States: `queued-label`, `preparing-label`, `uploading-label`, `offline-label`, `paused-label`, `failed-label`.
- Names of the buttons and the list: `pause-label`, `resume-label`, `retry-label`, `remove-label`, `move-label`, `files-label`.
- Announcements: `done-label`, `moved-label`.
- Refused files: `type-label`, `size-label`, `count-label`.

## Styling

Style it from your page's CSS, without changing the component or importing anything into it. Custom properties, inherited properties and `::part()` all reach into its shadow root.

- **Size:** it fills the width it is given; set `max-inline-size` on the element to cap it. The cards of `view="grid"` are at least `9.5rem` wide.
- **Fonts:** all text uses your page's font.
- **Colours:** the drop zone is `--sb-control-bg` with a `--sb-control-border` edge (`--sb-control-border-hover` under the pointer), and `--sb-brand-light` on `--sb-brand-subtle` while files are over it. The files are `--sb-surface-card`, their progress `--sb-brand`, a failed one `--sb-danger`. Text is `--sb-text-1`, `--sb-text-2` and `--sb-text-muted`, corners follow `--sb-control-radius`, and `--sb-notch: 0` makes the progress glide instead of stepping.
- **Parts:** `base`, `label`, `zone`, `prompt`, `button`, `hint`, `errors`, `files`, and in each `file` the `art`, `thumb`, `text`, `name`, `meta`, `bar`, `fill` and `action`. Your page's `::part()` rules win over the component's own, without `!important`.
- **States:** `:state(uploading)`, `:state(pending)` and `:state(disabled)`.

```html preview
<style>
  .my-upload { max-inline-size: 26rem; --sb-brand: #F97316; --sb-brand-light: #FDBA74; --sb-control-radius: 14px; --sb-notch: 0; }
  .my-upload::part(zone) { min-block-size: 11rem; }
</style>
<sb-upload class="my-upload" endpoint="/demo/upload" chunk-size="262144" max-size="16000000" multiple></sb-upload>
```

## Accessibility

The buttons are native, so everything works without dragging. A file that arrives and a file that moves are announced, refused files are an alert, and each upload is a `progressbar`. After a removal the focus goes to the next file.
