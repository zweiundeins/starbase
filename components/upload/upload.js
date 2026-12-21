// Generated from upload.ts by `go tool task ts`: edit the TypeScript, not this file.
import { rocket, startPeeking, stopPeeking } from 'datastar';
const peek = (fn) => {
    startPeeking();
    try {
        return fn();
    }
    finally {
        stopPeeking();
    }
};
// One ElementInternals per element: attachInternals() works once, and setup
// runs again when the element is re-attached.
const internals = new WeakMap();
const internalsOf = (host) => internals.get(host) ?? internals.set(host, host.attachInternals()).get(host);
// setup's part that needs the rendered template.
const begin = new WeakMap();
const locale = (tag) => { try {
    return Intl.getCanonicalLocales(tag?.replace(/_/g, '-') || [])[0];
}
catch { } };
// Loaded when the first file arrives: a page that only shows files never does.
let engine;
const load = () => (engine ??= import('./engine.js').catch((e) => ((engine = undefined), Promise.reject(e))));
const effects = {};
const parse = (v) => (Array.isArray(v) ? v : []).filter((f) => f && f.id != null).map((f) => ({ id: String(f.id), name: String(f.name ?? f.id), size: Number(f.size) || 0, type: String(f.type ?? ''), href: String(f.href ?? ''), thumb: String(f.thumb ?? '') }));
const make = (tag, cls, attrs = {}) => {
    const el = document.createElement(tag);
    el.className = cls;
    for (const [k, v] of Object.entries({ part: cls, ...attrs }))
        el.setAttribute(k, v);
    return el;
};
// 24px line icons.
const icons = {
    file: 'M6 2h8l4 4v16H6zM14 2v4h4',
    pause: 'M8 5v14M16 5v14',
    play: 'M7 4l12 8-12 8z',
    retry: 'M20 12a8 8 0 1 1-3-6.2M20 3v5h-5',
    remove: 'M6 6l12 12M18 6L6 18',
    move: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
};
const icon = (d) => {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.append(document.createElementNS(ns, 'path'));
    svg.firstElementChild.setAttribute('d', d);
    return svg;
};
const styles = /* css */ `
:host {
	--_notch: var(--sb-notch, 1);
	--_bg: var(--sb-control-bg, #0B1224);
	--_border: var(--sb-control-border, #283552);
	--_border-hover: var(--sb-control-border-hover, #3A4868);
	--_text: var(--sb-text-1, #F3F4FA);
	--_label: var(--sb-text-2, #AEBBDD);
	--_muted: var(--sb-text-muted, #7785A8);
	--_card: var(--sb-surface-card, #141D32);
	--_hover: var(--sb-surface-hover, #1A2540);
	--_brand: var(--sb-brand, #8C6BFF);
	--_brand-light: var(--sb-brand-light, #B09AFF);
	--_brand-subtle: var(--sb-brand-subtle, rgb(140 107 255 / 0.14));
	--_danger: var(--sb-danger, #F2777A);
	--_radius: var(--sb-control-radius, 6px);
	display: block;
	inline-size: 100%;
	container: sb-upload / inline-size;
}
:host([hidden]) { display: none; }
[hidden] { display: none !important; }
.base { position: relative; display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.6rem; color: var(--_text); font-size: 0.875rem; }
.base.off { opacity: 0.5; pointer-events: none; }
.layer { position: absolute; inset: 0; pointer-events: none; }
.label { color: var(--_label); font-size: 0.8125rem; font-weight: 600; }
.zone {
	position: relative;
	display: grid;
	justify-items: center;
	align-content: center;
	gap: 0.6rem;
	min-block-size: 8.5rem;
	padding: 1.25rem;
	box-sizing: border-box;
	border: 2px dashed var(--_border);
	border-radius: var(--_radius);
	background: var(--_bg);
	text-align: center;
	cursor: pointer;
	transition: border-color 160ms, background-color 160ms;
}
.zone:hover { border-color: var(--_border-hover); }
.over .zone { border-color: var(--_brand-light); border-style: solid; background: linear-gradient(var(--_brand-subtle), var(--_brand-subtle)), var(--_bg); }
.prompt { margin: 0; font-weight: 600; text-wrap: balance; }
.hint { margin: 0; color: var(--_muted); font-size: 0.8125rem; }
.picks { display: flex; flex-wrap: wrap; justify-content: center; gap: 0.5rem; }
button { font: inherit; color: inherit; cursor: pointer; }
.pick {
	min-block-size: 2.25rem;
	padding: 0.3rem 0.9rem;
	border: 1px solid var(--_border-hover);
	border-radius: var(--_radius);
	background: var(--_card);
	font-weight: 600;
}
.pick:hover { background: var(--_hover); }
button:focus-visible, a:focus-visible { outline: 2px solid var(--_brand-light); outline-offset: 2px; }
.errors { margin: 0; padding: 0; list-style: none; color: var(--_danger); font-size: 0.8125rem; }
.files { display: grid; gap: 0.5rem; margin: 0; padding: 0; list-style: none; }
.files:empty { display: none; }
.file {
	position: relative;
	display: grid;
	grid-template-columns: auto minmax(0, 1fr) auto;
	align-items: center;
	gap: 0.7rem;
	padding: 0.5rem;
	border: 1px solid var(--_border);
	border-radius: var(--_radius);
	background: var(--_card);
	transition: opacity 160ms, border-color 160ms;
}
.file.leaving { opacity: 0.45; }
.file.lifted { border-color: var(--_brand-light); z-index: 1; }
.file[data-phase="failed"] { border-color: var(--_danger); }
.art {
	position: relative;
	display: grid;
	place-items: center;
	inline-size: 2.5rem;
	aspect-ratio: 1;
	overflow: hidden;
	border-radius: calc(var(--_radius) - 2px);
	background: var(--_bg);
	color: var(--_muted);
}
.art > canvas.thumb, .art > img.thumb { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; }
.art > svg { inline-size: 60%; }
svg { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: square; }
.text { display: grid; gap: 0.15rem; min-inline-size: 0; }
.name { overflow: hidden; color: inherit; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.meta { color: var(--_muted); font-size: 0.75rem; font-variant-numeric: tabular-nums; }
.file[data-phase="failed"] .meta { color: var(--_danger); }
.bar { block-size: 4px; margin-block-start: 0.2rem; overflow: hidden; background: var(--_border); border-radius: calc(2px * (1 - var(--_notch))); }
.fill { block-size: 100%; background: var(--_brand); transform-origin: 0 50%; transition: transform 200ms steps(calc(4 + 996 * (1 - var(--_notch)))); }
.fill:dir(rtl) { transform-origin: 100% 50%; }
.file[data-phase="paused"] .fill { background: var(--_muted); }
.acts { display: flex; gap: 0.15rem; }
.act {
	display: grid;
	place-items: center;
	inline-size: 2rem;
	block-size: 2rem;
	padding: 0;
	border: 0;
	border-radius: var(--_radius);
	background: none;
	color: var(--_label);
}
.act:hover { background: var(--_hover); color: var(--_text); }
.act svg { inline-size: 1rem; }
.move { cursor: grab; touch-action: none; }
.move svg { stroke-width: 3; }
.grid .files { grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr)); }
.grid .file { grid-template-columns: minmax(0, 1fr) auto; align-content: start; align-items: start; gap: 0.5rem 0.25rem; }
.grid .art { grid-column: 1 / -1; inline-size: 100%; }
.single:has(.file) { grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
.single > .label, .single > .errors { grid-column: 1 / -1; }
.single .files { order: -1; }
.single > .label { order: -2; }
.single .art { inline-size: 6rem; }
.single:has(.file) .zone { min-block-size: 0; padding: 0; border-color: transparent; background: none; }
.single:has(.file) :is(.prompt, .hint) { display: none; }
@container sb-upload (inline-size < 24rem) {
	.single:has(.file) { grid-template-columns: minmax(0, 1fr); }
}
.sr { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (prefers-reduced-motion: reduce) { .zone, .file, .fill { transition: none; } }
@media (forced-colors: active) {
	.fill { background: Highlight; forced-color-adjust: none; }
	.over .zone { border-color: Highlight; }
	.layer { display: none; }
}
`;
rocket('sb-upload', {
    props: ({ bool, json, number, oneOf, string }) => ({
        endpoint: string.trim.docs({ description: 'URL of the tus server that takes the files (https://tus.io). Without it, files wait.' }),
        value: json.default(() => []).docs({ description: 'The stored files, from the server: [{id, name, size?, type?, href?, thumb?}]. id is the last part of the upload\'s URL. A new value replaces the list; files still on their way stay.' }),
        view: oneOf('list', 'grid', 'single').docs({ description: 'list: rows. grid: cards with a large preview. single: one file, a new one replaces it.' }),
        effect: string.trim.docs({ description: 'A showpiece on top of the plain look, loaded on first use.' }),
        label: string.trim.docs({ description: 'Visible label.' }),
        hint: string.docs({ description: 'Small print in the drop zone, e.g. what is allowed.' }),
        accept: string.trim.docs({ description: 'Allowed types, as in <input type="file">: "image/*,.pdf".' }),
        multiple: bool.docs({ description: 'Take several files. The view single always takes one.' }),
        maxFiles: number.min(0).docs({ description: 'Most files in the list, stored ones included. 0: no limit.' }),
        maxSize: number.min(0).docs({ description: 'Largest file in bytes, after shrinking. 0: no limit.' }),
        chunkSize: number.min(0).default(5242880).docs({ description: 'Bytes per request. A lost connection repeats at most one chunk. 0: the whole file in one request.' }),
        parallel: number.clamp(1, 10).default(3).docs({ description: 'Files uploading at the same time.' }),
        shrink: number.min(0).docs({ description: 'Re-encode JPEG, PNG and WebP images in the browser, at most this many pixels a side. It also removes the place and camera data. 0: send the original.' }),
        headers: json.default(() => ({})).docs({ description: 'Extra request headers, e.g. a CSRF token: {"X-CSRF-Token": "…"}.' }),
        manual: bool.docs({ description: 'Hold the files until the page calls start().' }),
        folders: bool.docs({ description: 'Take whole folders, dropped or picked.' }),
        camera: bool.docs({ description: 'Offer the camera on touch devices.' }),
        pasteAnywhere: bool.docs({ description: 'Take files pasted anywhere on the page, not only while the component has the focus.' }),
        reorder: bool.docs({ description: 'Let people sort the stored files, by dragging or with the arrow keys. Emits sb-move.' }),
        disabled: bool.docs({ description: 'Disable interaction.' }),
        name: string.trim.docs({ description: 'Name reported in the events and submitted with a form, once per stored file, with its id.' }),
        rev: number.docs({ description: 'Revision of the server\'s list, for commands: a new rev makes value win even when it is unchanged, so a refused removal or move reverts.' }),
        pending: bool.docs({ description: 'The page\'s word that a command is on its way: :state(pending) and aria-busy while present.' }),
        promptLabel: string.default('Drop a file here|Drop files here').docs({ description: 'The drop zone\'s text. Text before a | is for a component that takes one file.' }),
        browseLabel: string.default('Choose a file|Choose files').docs({ description: 'The button that opens the file dialog. Text before a | is for a component that takes one file.' }),
        folderLabel: string.default('Choose a folder').docs({ description: 'folders: the button that picks one.' }),
        cameraLabel: string.default('Take a photo').docs({ description: 'camera: the button that opens it.' }),
        filesLabel: string.default('Files').docs({ description: 'Accessible name of the file list.' }),
        queuedLabel: string.default('Waiting').docs({ description: 'State of a file that has not started.' }),
        preparingLabel: string.default('Preparing').docs({ description: 'State of an image being shrunk.' }),
        uploadingLabel: string.default('{percent} of {size}').docs({ description: 'State of a file on its way.' }),
        offlineLabel: string.default('Connection lost, trying again').docs({ description: 'State of a file that waits for the network or the server.' }),
        pausedLabel: string.default('Paused at {percent}').docs({ description: 'State of a paused file.' }),
        failedLabel: string.default('Upload failed').docs({ description: 'State of a file that did not make it.' }),
        pauseLabel: string.default('Pause {file}').docs({ description: 'Accessible name of a pause button.' }),
        resumeLabel: string.default('Resume {file}').docs({ description: 'Accessible name of a resume button.' }),
        retryLabel: string.default('Try {file} again').docs({ description: 'Accessible name of a retry button.' }),
        removeLabel: string.default('Remove {file}').docs({ description: 'Accessible name of a remove button.' }),
        moveLabel: string.default('Move {file}').docs({ description: 'reorder: accessible name of a drag handle.' }),
        movedLabel: string.default('{file} is now number {position} of {total}').docs({ description: 'reorder: announced after a move.' }),
        doneLabel: string.default('{file} uploaded').docs({ description: 'Announced when a file has arrived.' }),
        typeLabel: string.default('{file} is not an allowed type').docs({ description: 'Shown when accept refuses a file.' }),
        sizeLabel: string.default('{file} is larger than {size}').docs({ description: 'Shown when max-size refuses a file.' }),
        countLabel: string.default('Only {max} files fit, {file} was left out').docs({ description: 'Shown when max-files refuses a file.' }),
    }),
    manifest: {
        events: [
            { name: 'sb-upload', kind: 'custom-event', bubbles: true, composed: true, description: 'A file has arrived. detail: { name, id, url, file: { name, size, type, path } }. Post it as the command that adds the file; the server then lists its id in value.' },
            { name: 'sb-remove', kind: 'custom-event', bubbles: true, composed: true, description: 'Remove a stored file. detail: { name, id }. It fades until value comes without it.' },
            { name: 'sb-move', kind: 'custom-event', bubbles: true, composed: true, description: 'A stored file moved. detail: { name, id, before }: before is the next file\'s id, or null at the end.' },
            { name: 'sb-reject', kind: 'custom-event', bubbles: true, composed: true, description: 'A file was refused. detail: { name, file, reason }: type, size or count.' },
        ],
    },
    // Rendered once: a new render would drop the tiles, the focus and the uploads' marks.
    renderOnPropChange: false,
    setup: ({ $$, action, adoptStyles, cleanup, defineHostProp, emit, host, observeProps, overrideProp, props }) => {
        adoptStyles(host, styles);
        const ints = internalsOf(host), states = ints.states;
        const root = () => host.shadowRoot;
        const $ = (s) => root().querySelector(s);
        const lang = () => locale(host.closest('[lang]')?.lang || document.documentElement.lang);
        const fill = (text, values) => text.replace(/\{(\w+)\}/g, (all, k) => values[k] ?? all);
        const percent = (n) => new Intl.NumberFormat(lang(), { style: 'percent' }).format(Math.floor(n * 100) / 100);
        const bytes = (n) => {
            const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'];
            let i = 0;
            for (; n >= 1000 && i < units.length - 1; i++)
                n /= 1000;
            return new Intl.NumberFormat(lang(), { style: 'unit', unit: units[i], unitDisplay: i ? 'short' : 'long', maximumFractionDigits: n < 10 && i ? 1 : 0 }).format(n);
        };
        const one = () => props.view === 'single';
        const many = () => props.multiple && !one();
        let list = [];
        let ready = false;
        let seq = 0;
        let fx = null;
        const calm = matchMedia('(prefers-reduced-motion: reduce)');
        // --- the tiles, drawn here: data-for reuses rows by position, and a tile
        // holds a canvas, the focus and an effect's marks that belong to its file.
        const act = (kind, d) => {
            const b = make('button', 'act', { type: 'button', part: 'action ' + kind, 'data-act': kind });
            b.classList.add(kind);
            b.append(icon(d));
            return b;
        };
        const entry = (init) => {
            const tile = make('li', 'file', { 'data-ignore': '' });
            const art = make('span', 'art');
            art.append(icon(icons.file));
            const text = make('span', 'text');
            const bar = make('span', 'bar', { role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100' });
            bar.append(make('span', 'fill'));
            bar.style.display = 'block';
            bar.firstChild.style.display = 'block';
            text.append(make('a', 'name'), make('span', 'meta'), bar);
            const acts = make('span', 'acts');
            acts.append(act('move', icons.move), act('pause', icons.pause), act('remove', icons.remove));
            tile.append(art, text, acts);
            const e = { id: 'f' + ++seq, type: '', size: 0, phase: 'queued', progress: 0, bitmap: null, tile, art, file: null, path: '', href: '', stored: '', known: false, leaving: false, waiting: false, up: null, drawn: '', run: 0, ...init };
            tile.dataset.id = e.id;
            return e;
        };
        const stateText = (e) => {
            const v = { percent: percent(e.progress), size: bytes(e.size), file: e.name };
            switch (e.phase) {
                case 'stored': return e.size ? v.size : '';
                case 'uploading': return fill(e.waiting ? props.offlineLabel : props.uploadingLabel, v);
                default: return fill(props[`${e.phase}Label`], v);
            }
        };
        const draw = (e) => {
            const meta = stateText(e);
            const paused = e.phase === 'paused', failed = e.phase === 'failed';
            const canPause = !!e.file && !e.stored && (paused || failed || e.phase === 'uploading');
            const canMove = props.reorder && e.known && !e.leaving;
            const look = JSON.stringify([meta, e.phase, e.progress, e.name, e.href, e.leaving, canMove, props.disabled, props.pauseLabel, props.resumeLabel, props.retryLabel, props.removeLabel, props.moveLabel]);
            if (look === e.drawn)
                return;
            e.drawn = look;
            const q = (s) => e.tile.querySelector(s);
            e.tile.dataset.phase = e.phase;
            e.tile.classList.toggle('leaving', e.leaving);
            const name = q('.name');
            name.textContent = name.title = e.name;
            e.href ? (name.href = e.href) : name.removeAttribute('href');
            q('.meta').textContent = meta;
            const bar = q('.bar');
            bar.hidden = e.phase === 'stored' || failed;
            bar.setAttribute('aria-label', e.name);
            bar.setAttribute('aria-valuenow', String(Math.floor(e.progress * 100)));
            bar.setAttribute('aria-valuetext', meta);
            q('.fill').style.transform = `scaleX(${e.progress})`;
            const b = q('.pause'), d = failed ? icons.retry : paused ? icons.play : icons.pause;
            b.hidden = !canPause;
            b.querySelector('path').setAttribute('d', d);
            const say = (el, text) => (el.setAttribute('aria-label', fill(text, { file: e.name })), (el.title = el.ariaLabel));
            say(b, failed ? props.retryLabel : paused ? props.resumeLabel : props.pauseLabel);
            say(q('.remove'), props.removeLabel);
            q('.move').hidden = !canMove;
            say(q('.move'), props.moveLabel);
            for (const x of e.tile.querySelectorAll('button'))
                x.disabled = props.disabled || (e.leaving && x === q('.remove'));
        };
        const update = (e) => {
            draw(e);
            fx?.update?.(e);
            sync();
        };
        const thumb = (e, src) => {
            e.art.querySelector('.thumb')?.remove();
            let el;
            if (typeof src === 'string') {
                const img = make('img', 'thumb', { alt: '', loading: 'lazy' });
                img.src = src;
                el = img;
            }
            else {
                // A canvas, not a blob: URL, so a page's img-src needs nothing extra.
                const c = make('canvas', 'thumb');
                c.width = src.width;
                c.height = src.height;
                c.getContext('2d').drawImage(src, 0, 0);
                el = c;
            }
            e.art.prepend(el);
        };
        // Puts the tiles in the list's order, moving only those out of place, so the focus stays.
        const place = () => {
            if (!ready)
                return;
            const ul = $('.files');
            let at = ul.firstElementChild;
            for (const e of list) {
                if (e.tile === at)
                    at = at.nextElementSibling;
                else {
                    const a = root().activeElement;
                    ul.insertBefore(e.tile, at);
                    if (a && e.tile.contains(a))
                        a.focus();
                }
            }
        };
        const drop = (e) => {
            e.run++;
            const had = e.tile.contains(root().activeElement);
            const i = list.indexOf(e);
            list = list.filter((x) => x !== e);
            const gone = () => (e.tile.remove(), e.bitmap?.close());
            const bye = fx?.remove?.(e);
            bye ? void Promise.race([bye, new Promise((ok) => setTimeout(ok, 400))]).then(gone) : gone();
            // The focus goes to the neighbour, else to the picker.
            if (had)
                (list[Math.min(i, list.length - 1)]?.tile.querySelector('.remove') ?? $('.browse')).focus();
            sync();
        };
        // --- the server's list
        let served = host.getAttribute('value'), rev = host.getAttribute('rev');
        const adopt = () => {
            const want = parse(props.value);
            for (const e of [...list])
                if (e.known && !want.some((f) => f.id === e.stored))
                    drop(e);
            const known = want.map((f) => {
                const e = list.find((x) => x.stored === f.id) ?? entry({ name: f.name, stored: f.id });
                const fresh = !list.includes(e);
                Object.assign(e, { name: f.name, size: f.size || e.size, type: f.type || e.type, href: f.href, phase: 'stored', progress: 1, known: true, leaving: false });
                if (f.thumb && !e.bitmap && e.art.querySelector('img')?.getAttribute('src') !== f.thumb)
                    thumb(e, f.thumb);
                if (fresh)
                    queueMicrotask(() => list.includes(e) && fx?.add?.(e, null));
                return e;
            });
            list = [...known, ...list.filter((e) => !e.known)];
            place();
            list.forEach(draw);
            sync();
        };
        const settled = () => list.filter((e) => e.stored && !e.leaving);
        const moved = () => {
            const now = list.filter((e) => e.known).map((e) => e.stored);
            return parse(props.value).map((f) => f.id).join('\n') !== now.join('\n');
        };
        const sync = () => {
            const busy = list.some((e) => e.phase === 'uploading' || e.phase === 'preparing' || (e.phase === 'queued' && !props.manual && !!props.endpoint));
            states[busy ? 'add' : 'delete']('uploading');
            states[props.disabled ? 'add' : 'delete']('disabled');
            states[props.pending || list.some((e) => e.leaving) || moved() ? 'add' : 'delete']('pending');
            ints.ariaBusy = props.pending ? 'true' : null;
        };
        const mo = new MutationObserver(() => peek(() => {
            const v = host.getAttribute('value'), r = host.getAttribute('rev');
            const fresh = rev !== r || (v !== null && v !== served);
            (served = v), (rev = r);
            $$.aria = host.getAttribute('aria-label') ?? '';
            if (fresh)
                adopt();
        }));
        mo.observe(host, { attributes: true, attributeFilter: ['value', 'rev', 'aria-label'] });
        const revert = () => peek(adopt);
        defineHostProp('revert', { value: revert });
        // --- uploading
        const go = async (e, again = false) => {
            const run = ++e.run;
            const live = () => run === e.run && list.includes(e);
            const set = (phase) => live() && ((e.phase = phase), update(e));
            set(again ? 'uploading' : 'preparing');
            try {
                const { shrink, upload } = await load();
                if (!again && props.shrink) {
                    const small = await shrink(e.file, props.shrink);
                    if (!live())
                        return;
                    Object.assign(e, { file: small, name: small.name, size: small.size });
                }
                if (!live())
                    return;
                if (props.maxSize && e.size > props.maxSize)
                    return reject(e.name, 'size'), drop(e);
                set('uploading');
                e.up = upload({
                    endpoint: props.endpoint, file: e.file, path: e.path, chunk: props.chunkSize, headers: props.headers,
                    progress: (n) => live() && ((e.progress = e.size ? n / e.size : 1), update(e)),
                    waiting: (on) => live() && ((e.waiting = on), update(e)),
                });
                const url = await e.up.done;
                if (!live())
                    return;
                Object.assign(e, { progress: 1, up: null, stored: decodeURIComponent(new URL(url).pathname.replace(/\/+$/, '').split('/').pop()) });
                set('stored');
                say(fill(props.doneLabel, { file: e.name }));
                if (one())
                    for (const old of [...list])
                        if (old !== e && !old.known)
                            drop(old);
                emit('sb-upload', { name: props.name, id: e.stored, url, file: { name: e.name, size: e.size, type: e.type, path: e.path } });
            }
            catch {
                set('failed');
            }
            if (run === e.run)
                next();
        };
        const next = () => {
            if (props.manual && !started)
                return;
            if (!props.endpoint || props.disabled)
                return;
            let room = props.parallel - list.filter((e) => e.phase === 'uploading' || e.phase === 'preparing').length;
            for (const e of list)
                if (room > 0 && e.phase === 'queued')
                    room--, void go(e);
        };
        let started = false;
        defineHostProp('start', { value: () => peek(() => ((started = true), next())) });
        defineHostProp('uploading', { get: () => states.has('uploading') });
        let timer = 0;
        const say = (text) => {
            $$.said = '';
            clearTimeout(timer);
            timer = setTimeout(() => ($$.said = text), 50);
        };
        const reject = (file, reason) => {
            const text = fill(props[`${reason}Label`], { file, size: bytes(props.maxSize), max: String(props.maxFiles || 1) });
            $('.errors').append(Object.assign(document.createElement('li'), { textContent: text }));
            emit('sb-reject', { name: props.name, file, reason });
        };
        const allowed = (f) => !props.accept || props.accept.split(',').some((a) => {
            const t = a.trim().toLowerCase();
            return t.startsWith('.') ? f.name.toLowerCase().endsWith(t) : t.endsWith('/*') ? f.type.startsWith(t.slice(0, -1)) : f.type === t;
        });
        const add = (sources, from) => {
            if (props.disabled || !sources.length)
                return;
            started = false;
            $('.errors').replaceChildren();
            if (!many())
                sources = sources.slice(0, 1);
            for (const { file, path } of sources) {
                if (!allowed(file)) {
                    reject(file.name, 'type');
                    continue;
                }
                // An image that is shrunk first is measured after it.
                if (props.maxSize && file.size > props.maxSize && !(props.shrink && /^image\/(jpeg|png|webp)$/.test(file.type))) {
                    reject(file.name, 'size');
                    continue;
                }
                // The same file twice would resume the same upload.
                if (list.some((e) => e.file && !e.stored && e.path === path && e.name === file.name && e.file.size === file.size && e.file.lastModified === file.lastModified))
                    continue;
                if (!many())
                    for (const e of [...list])
                        if (!e.known)
                            (e.up?.cancel(), drop(e));
                if (many() && props.maxFiles && list.filter((e) => !e.leaving).length >= props.maxFiles) {
                    reject(file.name, 'count');
                    continue;
                }
                const e = entry({ name: file.name, type: file.type, size: file.size, file, path });
                list.push(e);
                place();
                draw(e);
                fx?.add?.(e, from);
                void load().then((m) => m.preview(file)).then((b) => {
                    if (!b)
                        return;
                    if (!list.includes(e))
                        return b.close();
                    e.bitmap = b;
                    thumb(e, b);
                    fx?.update?.(e);
                }, () => { });
            }
            sync();
            next();
        };
        const plain = (files) => [...files].map((file) => ({ file, path: file.webkitRelativePath || '' }));
        action('pick', (_, which) => {
            const input = $('input');
            input.accept = props.accept;
            input.multiple = many();
            input.toggleAttribute('webkitdirectory', which === 'folder');
            which === 'camera' ? input.setAttribute('capture', 'environment') : input.removeAttribute('capture');
            if (which === 'camera' && !input.accept)
                input.accept = 'image/*';
            input.click();
        });
        action('zone', ({ evt }) => evt.target.closest('button') || $('.browse').click());
        action('picked', ({ el }) => {
            const input = el;
            add(plain(input.files ?? []), null);
            input.value = ''; // so the same file can be picked again
        });
        // --- drag and drop, over the whole component
        const has = (evt) => !props.disabled && !!evt.dataTransfer?.types.includes('Files');
        const at = (evt) => {
            const r = $('.base').getBoundingClientRect();
            return { x: evt.clientX - r.left, y: evt.clientY - r.top };
        };
        const over = (on) => (($$.over = !!on), fx?.drag?.(on));
        action('over', ({ evt }) => {
            if (!has(evt))
                return;
            evt.preventDefault();
            evt.dataTransfer.dropEffect = 'copy';
            over(at(evt));
        });
        action('leave', ({ el, evt }) => {
            const to = evt.relatedTarget;
            if (!to || !el.contains(to))
                over(null);
        });
        action('drop', ({ evt }) => {
            const e = evt;
            if (!has(e))
                return;
            e.preventDefault();
            const from = at(e);
            over(null);
            // The entries have to be read now; the engine may still be on its way.
            const entries = [...e.dataTransfer.items].filter((i) => i.kind === 'file').map((i) => i.webkitGetAsEntry?.() ?? i.getAsFile()).filter((x) => x !== null);
            const files = plain(e.dataTransfer.files);
            if (!entries.some((x) => 'isDirectory' in x && x.isDirectory))
                return add(files, from);
            void load().then((m) => m.walk(entries, props.folders)).then((s) => host.isConnected && peek(() => add(s, from)), () => { });
        });
        const paste = (evt) => {
            const inside = evt.composedPath().includes(host);
            const files = evt.clipboardData?.files;
            if (!files?.length || evt.defaultPrevented || !(inside || props.pasteAnywhere))
                return;
            evt.preventDefault();
            peek(() => add(plain(files), null));
        };
        addEventListener('paste', paste);
        // --- the tiles' buttons
        const find = (evt) => list.find((e) => e.tile === evt.target.closest('.file'));
        action('act', ({ evt }) => {
            const e = find(evt), kind = evt.target.closest('.act')?.dataset.act;
            if (!e || props.disabled)
                return;
            if (kind === 'pause') {
                if (e.phase === 'uploading') {
                    e.run++;
                    e.up?.stop();
                    e.phase = 'paused';
                    e.waiting = false;
                    update(e);
                    next();
                }
                else
                    void go(e, e.phase === 'paused' || !props.shrink || !!e.up);
            }
            if (kind === 'remove') {
                if (e.stored)
                    emit('sb-remove', { name: props.name, id: e.stored });
                if (e.known)
                    (e.leaving = true), update(e);
                else
                    e.up?.cancel(), drop(e), next();
            }
        });
        const shift = (e, to) => {
            const known = list.filter((x) => x.known);
            const from = known.indexOf(e);
            to = Math.max(0, Math.min(known.length - 1, to));
            if (to === from)
                return false;
            known.splice(to, 0, ...known.splice(from, 1));
            list = [...known, ...list.filter((x) => !x.known)];
            place();
            return true;
        };
        const announce = (e) => {
            const known = list.filter((x) => x.known);
            const i = known.indexOf(e);
            say(fill(props.movedLabel, { file: e.name, position: String(i + 1), total: String(known.length) }));
            emit('sb-move', { name: props.name, id: e.stored, before: known[i + 1]?.stored ?? null });
            sync();
        };
        action('key', ({ evt }) => {
            const e = find(evt), k = evt.key;
            if (!e || !evt.target.closest('.move'))
                return;
            const rtl = host.matches(':dir(rtl)');
            const step = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1 }[k];
            if (!step)
                return;
            evt.preventDefault();
            if (shift(e, list.filter((x) => x.known).indexOf(e) + step))
                announce(e);
        });
        let held = null;
        action('down', ({ evt }) => {
            const p = evt, e = find(evt), b = evt.target.closest('.move');
            if (!e || !b || p.button || props.disabled)
                return;
            b.setPointerCapture(p.pointerId);
            held = { e, start: list.indexOf(e) };
            e.tile.classList.add('lifted');
        });
        action('drag', ({ evt }) => {
            if (!held)
                return;
            const p = evt;
            const under = list.find((x) => {
                const r = x.tile.getBoundingClientRect();
                return x.known && p.clientX >= r.left && p.clientX <= r.right && p.clientY >= r.top && p.clientY <= r.bottom;
            });
            if (under && under !== held.e)
                shift(held.e, list.indexOf(under));
        });
        action('up', ({ evt }) => {
            if (!held)
                return;
            const { e, start } = held;
            held = null;
            e.tile.classList.remove('lifted');
            if (evt.type === 'pointercancel')
                shift(e, start);
            else if (list.indexOf(e) !== start)
                announce(e);
        });
        // --- the effect
        const probe = document.createElement('canvas');
        probe.width = probe.height = 1;
        const pen = probe.getContext('2d', { willReadFrequently: true });
        let which = '';
        const dress = async () => {
            const want = props.effect;
            if (want === which || !ready)
                return;
            which = want;
            fx?.destroy();
            fx = null;
            $('.fx').textContent = '';
            $('.layer').replaceChildren();
            const mod = await effects[want]?.().catch(() => null);
            if (!mod || which !== want || !host.isConnected)
                return;
            $('.fx').textContent = mod.css;
            const stage = {
                host, view: props.view, zone: $('.zone'), layer: $('.layer'),
                reduced: () => calm.matches,
                notch: () => Number(getComputedStyle(host).getPropertyValue('--sb-notch') || 1),
                color: (token, fallback) => {
                    pen.fillStyle = fallback;
                    pen.fillStyle = getComputedStyle(host).getPropertyValue(token).trim() || fallback;
                    pen.clearRect(0, 0, 1, 1);
                    pen.fillRect(0, 0, 1, 1);
                    const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
                    return `rgb(${r}, ${g}, ${b})`;
                },
            };
            fx = mod.create(stage);
            for (const e of list)
                fx.add?.(e, null);
        };
        const refresh = () => fx?.refresh?.();
        const ro = new ResizeObserver(refresh);
        const themes = new MutationObserver(refresh);
        calm.addEventListener('change', refresh);
        // --- props into the template's signals
        const take = () => {
            for (const k of ['label', 'hint', 'view', 'disabled', 'folders', 'camera', 'folderLabel', 'cameraLabel', 'filesLabel'])
                $$[k] = props[k];
            for (const k of ['promptLabel', 'browseLabel']) {
                const [a, b] = props[k].split('|');
                $$[k] = many() ? b ?? a : a;
            }
        };
        $$.over = false;
        $$.said = '';
        $$.aria = host.getAttribute('aria-label') ?? '';
        take();
        observeProps(() => peek(() => {
            take();
            if (!ready)
                return;
            list.forEach(draw);
            sync();
            next();
            void dress();
        }));
        // What is stored now: the server's own objects, then the files it doesn't list yet.
        overrideProp('value', () => peek(() => settled().map((e) => props.value.find?.((f) => String(f?.id) === e.stored) ?? { id: e.stored, name: e.name, size: e.size, type: e.type })), () => { });
        begin.set(host, () => peek(() => {
            ready = true;
            adopt();
            ro.observe($('.base'));
            themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-sb-theme', 'data-sb-style', 'class', 'style'] });
            void dress();
        }));
        // --- the form it sits in, until Rocket can declare form association
        const form = host.closest('form');
        const top = host.getRootNode();
        const onData = (evt) => evt.target === form && peek(() => props.name && !props.disabled && settled().forEach((e) => evt.formData.append(props.name, e.stored)));
        const onReset = (evt) => evt.target === form && !evt.defaultPrevented && peek(() => {
            for (const e of [...list])
                if (!e.known)
                    (e.up?.cancel(), drop(e));
            $('.errors').replaceChildren();
            adopt();
        });
        top.addEventListener('formdata', onData);
        top.addEventListener('reset', onReset);
        cleanup(() => {
            clearTimeout(timer);
            for (const e of list)
                e.run++, e.up?.stop(), e.bitmap?.close();
            fx?.destroy();
            mo.disconnect();
            ro.disconnect();
            themes.disconnect();
            calm.removeEventListener('change', refresh);
            removeEventListener('paste', paste);
            top.removeEventListener('formdata', onData);
            top.removeEventListener('reset', onReset);
        });
    },
    onFirstRender: ({ host }) => begin.get(host)(),
    render: ({ html }) => html `
		<style class="fx"></style>
		<div class="base" part="base" role="group"
			data-attr:aria-labelledby="$$label ? 'label' : null"
			data-attr:aria-label="$$label ? null : $$aria || null"
			data-class="{over: $$over, off: $$disabled, grid: $$view === 'grid', single: $$view === 'single'}"
			data-on:dragenter="@over()" data-on:dragover="@over()" data-on:dragleave="@leave()" data-on:drop="@drop()">
			<span id="label" class="label" part="label" data-show="$$label" data-text="$$label"></span>
			<div class="zone" part="zone" data-on:click="@zone()">
				<p class="prompt" part="prompt" data-text="$$promptLabel"></p>
				<div class="picks">
					<button class="pick browse" part="button" type="button" data-attr:disabled="$$disabled" data-text="$$browseLabel" data-on:click="@pick('files')"></button>
					<button class="pick" part="button" type="button" data-show="$$folders" data-attr:disabled="$$disabled" data-text="$$folderLabel" data-on:click="@pick('folder')"></button>
					<button class="pick camera" part="button" type="button" data-show="$$camera && matchMedia('(pointer: coarse)').matches" data-attr:disabled="$$disabled" data-text="$$cameraLabel" data-on:click="@pick('camera')"></button>
				</div>
				<p class="hint" part="hint" data-show="$$hint" data-text="$$hint"></p>
				<input type="file" hidden data-on:change="@picked()" data-on:click="evt.stopPropagation()">
			</div>
			<ul class="errors" part="errors" role="alert" data-ignore></ul>
			<ul class="files" part="files" role="list" data-attr:aria-label="$$filesLabel" data-ignore-morph
				data-on:click="@act()" data-on:keydown="@key()"
				data-on:pointerdown="@down()" data-on:pointermove="@drag()" data-on:pointerup="@up()" data-on:pointercancel="@up()"></ul>
			<div class="layer" aria-hidden="true" data-ignore></div>
			<span class="sr" role="status" data-text="$$said"></span>
		</div>
	`,
});
