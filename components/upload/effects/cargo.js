// Generated from cargo.ts by `go tool task ts`: edit the TypeScript, not this file.
// Cargo bay: the drop zone opens like an airlock, a file docks as a crate,
// and the crate fills with the file's pixels, cell by cell, as bytes arrive.
import { base, canvas, cover, div, hash, rng, rtl } from './kit.js';
export const css = base + /* css */ `
.fx-cg, .fx-cg-lock, .fx-cg-fly {
	--_n: var(--sb-notch, 1);
	--_st: calc(1000 - 994 * var(--_n));
	--_edge: var(--sb-border-strong, #3A4868);
	--_bg: var(--sb-surface-inset, #0B1224);
	--_ok: var(--sb-ok, #6EF59A);
	--_warn: var(--sb-warn, #F5C451);
	--_q: calc(2px * var(--_n));
	--_r: calc(100% - var(--_q));
}
.fx-cg { inset: 0; }
.fx-cg-box {
	box-sizing: border-box;
	overflow: hidden;
	border: 2px solid var(--_edge);
	border-radius: calc((1 - var(--_n)) * 14%);
	background: radial-gradient(circle, var(--_edge) 1px, #0000 1.5px) 0 0 / var(--_c) var(--_c) content-box, var(--_bg);
	padding: 2px;
	clip-path: polygon(0 var(--_q), var(--_q) var(--_q), var(--_q) 0, var(--_r) 0, var(--_r) var(--_q), 100% var(--_q), 100% var(--_r), var(--_r) var(--_r), var(--_r) 100%, var(--_q) 100%, var(--_q) var(--_r), 0 var(--_r));
	transition: border-color .2s, opacity .2s;
}
.fx-go .fx-cg-box { transition: border-color .2s, opacity .2s, transform .2s steps(var(--_st)); }
.fx-soft .fx-cg-box, .fx-soft.fx-cg-box { clip-path: none; }
.fx-cg-fill, .fx-cg-grid { inset: 4px; inline-size: calc(100% - 8px); block-size: calc(100% - 8px); }
.fx-cg-fill { image-rendering: pixelated; transition: filter .3s; }
.fx-soft .fx-cg-fill { image-rendering: auto; }
.fx-go.fx-soft .fx-cg-fill { transition: filter .3s, clip-path .25s linear; }
.fx-cg-grid { background: linear-gradient(var(--_bg) 1px, #0000 1px) 0 0 / var(--_c) var(--_c), linear-gradient(90deg, var(--_bg) 1px, #0000 1px) 0 0 / var(--_c) var(--_c); }
.fx-soft .fx-cg-grid { display: none; }
.fx-cg-hot { inset: 4px auto auto 4px; background: var(--sb-text-1, #F3F4FA); opacity: 0; }
.fx-cg-box::after { content: ''; position: absolute; inset: 0; background: linear-gradient(var(--sb-accent, #65BFFF) 0 2px, #0000 2px); opacity: 0; }
.fx-cg-mark { inset: 0; }
.fx-cg-mark::before, .fx-cg-mark::after {
	content: '';
	position: absolute;
	box-sizing: border-box;
	opacity: 0;
	transform: scale(0);
	transition: opacity .1s;
}
.fx-go .fx-cg-mark::before, .fx-go .fx-cg-mark::after { transition: transform .28s steps(var(--_st)), opacity .1s; }

[data-p=queued] .fx-cg-box { opacity: .55; }
[data-p=preparing] .fx-cg-box::after { opacity: .9; }
[data-p=uploading] .fx-cg-box { border-color: var(--sb-brand-light, #B09AFF); }
[data-p=uploading] .fx-cg-hot { opacity: .9; }

[data-p=paused] .fx-cg-box { border-color: var(--_warn); }
[data-p=paused] .fx-cg-fill { filter: saturate(.5); }
[data-p=paused] .fx-cg-mark::before, [data-p=paused] .fx-cg-mark::after {
	inset-block: 22%;
	inline-size: max(5px, 14%);
	border: 3px solid var(--_warn);
	background: var(--_bg);
	opacity: 1;
	transform: none;
}
.fx-cg-mark::before { left: 0; transform: translateX(-120%); }
.fx-cg-mark::after { right: 0; transform: translateX(120%); }
[data-p=paused] .fx-cg-mark::before { border-left: 0; }
[data-p=paused] .fx-cg-mark::after { border-right: 0; }

[data-p=stored] .fx-cg-box { border-color: var(--_ok); }
[data-p=stored] .fx-cg-mark::before {
	inset: 0;
	background: linear-gradient(var(--_ok) 0 0) center / 100% max(2px, 5%) no-repeat, linear-gradient(var(--_ok) 0 0) center / max(2px, 5%) 100% no-repeat;
	opacity: 1;
	transform: none;
}
[data-p=stored] .fx-cg-mark::after {
	inset: 36%;
	border: 2px solid var(--_bg);
	border-radius: calc((1 - var(--_n)) * 50%);
	background: var(--_ok);
	opacity: 1;
	transform: none;
	transition-delay: .16s;
}

[data-p=failed] .fx-cg-box { border-color: var(--sb-danger, #F2777A); transform: rotate(-5deg); }
[data-p=failed] .fx-cg-fill { filter: grayscale(.8) brightness(.75); }
[data-p=failed] .fx-cg-mark::before {
	inset: 0;
	background: var(--sb-danger, #F2777A);
	clip-path: polygon(60% 0, calc(46% + 14% * var(--_n)) 28%, 46% 28%, calc(56% - 10% * var(--_n)) 52%, 56% 52%, calc(38% + 18% * var(--_n)) 76%, 38% 76%, 38% 100%, 47% 100%, 47% 76%, calc(47% + 18% * var(--_n)) 76%, 65% 52%, calc(65% - 10% * var(--_n)) 52%, 55% 28%, calc(55% + 14% * var(--_n)) 28%, 69% 0);
	opacity: 1;
	transform: rotate(-5deg);
	transition: none;
}

.fx-go.fx-cg { animation: fx-cg-land .24s steps(var(--_st)); }
.fx-go[data-p=preparing] .fx-cg-box::after { animation: fx-cg-scan .7s steps(calc(var(--_st) + 4)) infinite alternate; }
.fx-go[data-p=uploading] .fx-cg-hot { animation: fx-cg-blink .5s steps(var(--_st)) infinite alternate; }
.fx-go[data-p=failed] .fx-cg-box { animation: fx-cg-hit .3s steps(var(--_st)); }
.fx-go[data-p=stored] .fx-cg-mark::before { animation: fx-cg-stamp .3s steps(var(--_st)); }
.fx-go[data-p=stored] .fx-cg-mark::after { animation: fx-cg-stamp .3s .16s steps(var(--_st)) backwards; }
@keyframes fx-cg-land { from { opacity: .3; transform: translateY(-22%) scale(1.12); } }
@keyframes fx-cg-scan { to { transform: translateY(100%); } }
@keyframes fx-cg-blink { to { opacity: .15; } }
@keyframes fx-cg-hit { 20% { translate: -7% 3%; } 50% { translate: 6% -2%; } 80% { translate: -3% 1%; } }
@keyframes fx-cg-stamp { from { opacity: 0; transform: scale(2.4); } }

.fx-cg-lock { overflow: hidden; opacity: 0; transition: opacity .12s .34s; }
.fx-cg-lock.fx-on { opacity: 1; transition: opacity .06s; }
.fx-cg-bay { inset: 0; box-shadow: inset 0 0 0 2px var(--sb-accent, #65BFFF), inset 0 0 28px -6px var(--sb-accent, #65BFFF); }
.fx-cg-bay::before, .fx-cg-bay::after {
	content: '';
	position: absolute;
	inset: auto 14% 7px;
	block-size: 4px;
	border-radius: calc((1 - var(--_n)) * 2px);
	background: repeating-linear-gradient(90deg, var(--sb-accent, #65BFFF) 0 4px, #0000 4px 16px);
}
.fx-cg-bay::after { translate: 8px; opacity: .2; }
.fx-go .fx-cg-bay::before, .fx-go .fx-cg-bay::after { animation: fx-cg-blink .4s steps(var(--_st)) infinite alternate; }
.fx-go .fx-cg-bay::after { animation-direction: alternate-reverse; }
.fx-cg-door {
	inset-block: 0;
	inline-size: 50%;
	background: var(--sb-surface-hover, #1A2540);
	box-shadow: inset 0 0 0 2px var(--_edge);
}
.fx-go .fx-cg-door { transition: transform .36s steps(calc(var(--_st) + 2)); }
.fx-cg-door::after {
	content: '';
	position: absolute;
	inset-block: 0;
	inline-size: 8px;
	background: repeating-linear-gradient(0deg, var(--_warn) 0 8px, #0000 8px 16px), var(--_edge);
}
.fx-cg-door:nth-child(2) { inset-inline-start: 0; }
.fx-cg-door:nth-child(2)::after { inset-inline-end: 0; }
.fx-cg-door:nth-child(3) { inset-inline-end: 0; }
.fx-cg-door:nth-child(3)::after { inset-inline-start: 0; }
.fx-on .fx-cg-door:nth-child(2) { transform: translateX(calc(-88% * var(--_d))); }
.fx-on .fx-cg-door:nth-child(3) { transform: translateX(calc(88% * var(--_d))); }
.fx-cg-aim {
	inset: 0 auto auto 0;
	margin: -15px;
	inline-size: 30px;
	block-size: 30px;
	--_p: linear-gradient(var(--sb-accent, #65BFFF) 0 0);
	background: var(--_p) 0 0, var(--_p) 100% 0, var(--_p) 0 100%, var(--_p) 100% 100%;
	background-size: 6px 6px;
	background-repeat: no-repeat;
}
`;
export const create = (stage) => {
    const crates = new Map();
    const flights = new Set();
    const lock = div(stage.layer, 'fx-cg-lock');
    div(lock, 'fx-cg-bay');
    div(lock, 'fx-cg-door');
    div(lock, 'fx-cg-door');
    const aim = div(lock, 'fx-cg-aim');
    const mode = (e) => {
        e.classList.toggle('fx-go', !stage.reduced());
        e.classList.toggle('fx-soft', !stage.notch());
    };
    // The lock lies over the zone; the layer may be larger.
    const place = () => {
        const z = stage.zone.getBoundingClientRect(), l = stage.layer.getBoundingClientRect();
        lock.style.cssText = `left:${z.x - l.x}px;top:${z.y - l.y}px;width:${z.width}px;height:${z.height}px;--_d:${rtl(stage.host) ? -1 : 1}`;
        mode(lock);
        return z;
    };
    const fit = (c) => {
        const size = Math.min(c.item.art.clientWidth, c.item.art.clientHeight);
        c.n = Math.max(5, Math.min(12, Math.round(size / 14)));
        c.cell = Math.max(1, Math.floor((size - 8) / c.n));
        const side = c.cell * c.n + 8;
        c.box.style.cssText = `left:${(c.item.art.clientWidth - side) / 2}px;top:${(c.item.art.clientHeight - side) / 2}px;width:${side}px;height:${side}px;--_c:${c.cell}px`;
        c.of = undefined;
    };
    const draw = (c) => {
        const { item, g, n, cell } = c, soft = !stage.notch(), flip = rtl(item.art);
        mode(c.root);
        c.root.dataset.p = item.phase;
        if (c.of !== item.bitmap) {
            c.of = item.bitmap;
            const px = soft ? Math.round(n * cell * devicePixelRatio) : n;
            g.canvas.width = g.canvas.height = px;
            if (item.bitmap)
                (g.imageSmoothingQuality = 'high'), cover(g, item.bitmap);
            else {
                // Cargo without a picture: cells in two theme colours, the same for the same file.
                const r = rng(hash(item.name + item.size)), u = px / n;
                const ink = [stage.color('--sb-brand', '#8C6BFF'), stage.color('--sb-accent', '#65BFFF')];
                for (let i = 0; i < n * n; i++) {
                    g.globalAlpha = 0.5 + 0.5 * r();
                    g.fillStyle = ink[r() < 0.25 ? 1 : 0];
                    g.fillRect((i % n) * u, ((i / n) | 0) * u, u + 1, u + 1);
                }
            }
        }
        const p = item.phase == 'stored' ? 1 : item.progress;
        const k = soft ? p * n * n : Math.floor(p * n * n + 1e-6), rows = soft ? k / n : Math.floor(k / n), cols = soft ? 0 : k % n;
        const top = 100 - (rows * 100) / n, x = (cols * 100) / n, a = flip ? 100 : 0, b = flip ? 100 - x : x;
        c.g.canvas.style.clipPath = `polygon(${a}% 100%,${a}% ${top - 100 / n}%,${b}% ${top - 100 / n}%,${b}% ${top}%,${100 - a}% ${top}%,${100 - a}% 100%)`;
        const hx = (flip ? n - 1 - cols : cols) * cell, hy = (n - 1 - rows) * cell;
        c.hot.style.cssText = p < 1 ? (soft ? `width:${n * cell}px;height:2px;transform:translateY(${(1 - p) * n * cell - 1}px)` : `width:${cell}px;height:${cell}px;transform:translate(${hx}px,${hy}px)`) : 'display:none';
    };
    return {
        drag(at) {
            if (at && !lock.classList.contains('fx-on'))
                place();
            lock.classList.toggle('fx-on', !!at);
            if (at)
                aim.style.transform = `translate(${at.x - lock.offsetLeft}px,${at.y - lock.offsetTop}px)`;
        },
        add(item, from) {
            const root = div(item.art, 'fx-cg'), box = div(root, 'fx-cg-box');
            const c = { item, root, box, g: canvas(box, 'fx-cg-fill').getContext('2d'), hot: (div(box, 'fx-cg-grid'), div(box, 'fx-cg-hot')), n: 0, cell: 0, of: undefined };
            div(root, 'fx-cg-mark');
            crates.set(item.id, c);
            fit(c);
            draw(c);
            if (!from || stage.reduced())
                return;
            // An empty crate flies in over the layer, since a tile may clip its art.
            const a = item.art.getBoundingClientRect(), l = stage.layer.getBoundingClientRect();
            const fly = div(stage.layer, 'fx-cg-box fx-cg-fly');
            const side = c.cell * c.n + 8, x = a.x - l.x + (a.width - side) / 2, y = a.y - l.y + (a.height - side) / 2;
            fly.style.cssText = `left:${x}px;top:${y}px;width:${side}px;height:${side}px;--_c:${c.cell}px`;
            mode(fly);
            flights.add(fly);
            root.style.visibility = 'hidden';
            const land = () => {
                fly.remove();
                flights.delete(fly);
                root.style.visibility = '';
            };
            fly.animate({ transform: [`translate(${from.x - x - side / 2}px,${from.y - y - side / 2}px) scale(.4) rotate(-24deg)`, 'none'], opacity: [0.4, 1] }, { duration: 380, easing: stage.notch() ? 'steps(9)' : 'cubic-bezier(.2,.8,.3,1)' }).finished.then(land, land);
        },
        update(item) {
            const c = crates.get(item.id);
            if (c)
                (c.item = item), draw(c);
        },
        remove(item) {
            const c = crates.get(item.id);
            crates.delete(item.id);
            if (!c)
                return;
            const gone = () => c.root.remove();
            if (stage.reduced())
                return gone();
            return c.root
                .animate({ opacity: [1, 0], transform: ['none', 'translateY(40%) scale(.6) rotate(8deg)'] }, { duration: 220, easing: stage.notch() ? 'steps(5)' : 'ease-in', fill: 'forwards' })
                .finished.then(gone, gone);
        },
        refresh() {
            place();
            for (const c of crates.values())
                fit(c), draw(c);
        },
        destroy() {
            lock.remove();
            for (const f of flights)
                f.remove();
            for (const c of crates.values())
                c.root.remove();
            crates.clear();
        },
    };
};
