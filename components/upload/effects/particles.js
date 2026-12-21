// Generated from particles.ts by `go tool task ts`: edit the TypeScript, not this file.
// Particle stream: a dropped file breaks into dust that streams to its tile,
// circles there, and settles from the centre outwards into the picture.
import { base, canvas, cover, div, hash, picture, rng, ticker } from './kit.js';
export const css = base + /* css */ `
.fx-pt, .fx-pt canvas, .fx-pt-sky { inset: 0; inline-size: 100%; block-size: 100%; image-rendering: pixelated; }
.fx-soft.fx-pt-sky, .fx-soft canvas { image-rendering: auto; }
.fx-pt { overflow: hidden; border-radius: inherit; --_st: calc(1000 - 994 * var(--sb-notch, 1)); }
.fx-pt canvas { transition: opacity .3s, filter .3s; }
[data-p=queued] > canvas, [data-p=paused] > canvas + canvas { opacity: .45; }
[data-p=failed] > canvas { opacity: .4; filter: grayscale(.9); }
[data-p=failed] > canvas + canvas { opacity: 1; filter: none; }
.fx-pt::after { content: ''; position: absolute; inset: 0; background: var(--sb-text-1, #F3F4FA); opacity: 0; }
.fx-go.fx-pt-done::after { animation: fx-pt-flash .45s steps(var(--_st)); }
@keyframes fx-pt-flash { from { opacity: .85; } }
`;
const SETTLE = 260, FLIGHT = 700, STAGGER = 450, FALL = 450, LONG_AGO = -1e9;
export const create = (stage) => {
    const dusts = new Map();
    const sky = canvas(stage.layer, 'fx-pt-sky').getContext('2d');
    const probe = canvas(null).getContext('2d', { willReadFrequently: true });
    let sparks = [], inks = [], soft = false, scale = 0.5, inked = false, used = false;
    const tune = () => {
        soft = !stage.notch();
        scale = soft ? Math.min(2, devicePixelRatio) : 0.5;
        inks = [['--sb-brand-light', '#B09AFF'], ['--sb-accent', '#65BFFF'], ['--sb-text-1', '#F3F4FA'], ['--sb-ok', '#6EF59A'], ['--sb-danger', '#F2777A']].map(([t, f]) => stage.color(t, f));
        sky.canvas.width = Math.ceil(stage.layer.clientWidth * scale);
        sky.canvas.height = Math.ceil(stage.layer.clientHeight * scale);
        sky.canvas.classList.toggle('fx-soft', soft);
    };
    // A grain: one canvas pixel in the pixel look, a round dot otherwise.
    const dot = (p, x, y) => {
        if (soft)
            p.moveTo(x + scale * 1.2, y), p.arc(x, y, scale * 1.2, 0, 7);
        else
            p.rect(Math.floor(x), Math.floor(y), 1, 1);
    };
    const paths = () => inks.map(() => new Path2D());
    const fill = (g, ps) => ps.forEach((p, i) => ((g.fillStyle = inks[i]), g.fill(p)));
    const burst = (art, ink, many, now) => {
        const a = art.getBoundingClientRect(), l = stage.layer.getBoundingClientRect();
        for (let i = 0; i < many; i++) {
            const th = Math.random() * 7, v = (0.6 + Math.random()) * a.width;
            sparks.push({ x: a.x - l.x + a.width / 2, y: a.y - l.y + a.height / 2, vx: Math.cos(th) * v, vy: Math.sin(th) * v, die: now + 250 + Math.random() * 350, ink: ink < 0 ? i % 3 : ink });
        }
    };
    const fit = (d) => {
        const art = d.item.art, w = art.clientWidth || 1, h = art.clientHeight || 1, size = Math.min(w, h);
        const n = (d.n = Math.max(4, Math.min(24, Math.round(size / Math.max(4, Math.round(size / 20))))));
        const r = rng(hash(d.item.id)), far = new Float32Array(n * n);
        for (let i = 0; i < n * n; i++)
            far[i] = Math.hypot((i % n) + 0.5 - n / 2, ((i / n) | 0) + 0.5 - n / 2) + (soft ? 0 : r() * 1.6);
        d.cell = Uint16Array.from(far.keys()).sort((p, q) => far[p] - far[q]);
        d.orbit = Float32Array.from({ length: n * n * 3 }, (_, i) => (i % 3 == 0 ? r() * 7 : i % 3 == 1 ? 0.16 + 0.32 * Math.sqrt(r()) : 0.7 + r()));
        d.land = new Float64Array(n * n);
        d.b.canvas.width = Math.ceil(w * scale);
        d.b.canvas.height = Math.ceil(h * scale);
        d.root.classList.toggle('fx-soft', soft);
        d.src = null;
        d.mark = d.count = 0;
        d.snap = d.stale = true;
        d.done = false;
    };
    const settled = (d) => {
        const { a, n, item } = d, c = a.canvas, src = d.src;
        if (d.done || soft) {
            const px = Math.round(Math.min(item.art.clientWidth, item.art.clientHeight) * devicePixelRatio) || 1;
            c.width = c.height = px;
            if (!d.done) {
                if (!d.count)
                    return;
                const at = d.cell[d.count - 1];
                a.arc(px / 2, px / 2, (Math.hypot((at % n) + 0.5 - n / 2, ((at / n) | 0) + 0.5 - n / 2) + 0.75) * (px / n), 0, 7);
                a.clip();
            }
            a.imageSmoothingEnabled = soft || src == item.bitmap;
            cover(a, src);
        }
        else {
            c.width = c.height = n;
            const img = a.createImageData(n, n), px = new Uint32Array(img.data.buffer);
            for (let r = 0; r < d.count; r++)
                px[d.cell[r]] = d.rgba[d.cell[r]];
            a.putImageData(img, 0, 0);
        }
    };
    let layer = null, skyDust = [], preps = 0, flock = 0, tail = 3;
    const step = (d, now, dt, still) => {
        const { item, n, b } = d, total = n * n, phase = item.phase, bw = b.canvas.width, bh = b.canvas.height;
        if (!d.src || d.of != item.bitmap) {
            // A few pictures a frame, so a drop of many files costs no long one.
            if (--preps < 0)
                return true;
            d.of = item.bitmap;
            d.src = picture(item, stage, soft ? Math.round(bw * (devicePixelRatio / scale)) : 32);
            probe.canvas.width = probe.canvas.height = n;
            probe.imageSmoothingQuality = 'high';
            cover(probe, d.src);
            d.rgba = new Uint32Array(probe.getImageData(0, 0, n, n).data.buffer);
            d.dirty = true;
        }
        const run = !still && (phase == 'uploading' || phase == 'preparing');
        if (run)
            d.clock += (dt / 1000) * (phase == 'uploading' ? 1 : 0.4);
        const to = phase == 'stored' ? total : Math.floor(item.progress * total + 1e-6);
        if (to < d.mark) {
            d.land.fill(0, to, d.mark);
            if (d.count > to)
                (d.count = to), (d.dirty = true);
        }
        for (let r = d.mark; r < to; r++)
            d.land[r] = still || d.snap ? LONG_AGO : now + Math.min(r - d.mark, 80) * 3;
        d.mark = to;
        d.snap = false;
        while (d.count < to && now - d.land[d.count] >= SETTLE)
            d.count++, (d.dirty = true);
        const done = phase == 'stored' && d.count == total;
        if (done != d.done) {
            d.done = done;
            d.dirty = true;
            if (done && d.live && !still)
                d.root.classList.add('fx-pt-done'), burst(item.art, 3, soft ? 28 : 18, now);
        }
        if (phase != 'stored')
            d.live = true;
        if (d.dirty)
            settled(d), (d.dirty = false);
        const flying = d.from && now - d.born < STAGGER + FLIGHT, falling = phase == 'failed' && now - d.fell < FALL;
        const moving = run || !!flying || falling || d.count < d.mark;
        if (!moving && !d.stale)
            return false;
        // One more frame after the last movement, to draw where it ended.
        d.stale = moving;
        b.clearRect(0, 0, bw, bh);
        if (d.count == total)
            return true;
        const ps = paths();
        let ax = 0, ay = 0, aw = 0, ah = 0, nx = 0, ny = 0;
        if (flying) {
            flock++;
            const r = item.art.getBoundingClientRect();
            layer ??= stage.layer.getBoundingClientRect();
            ax = r.x - layer.x;
            ay = r.y - layer.y;
            aw = r.width;
            ah = r.height;
            nx = ay + ah / 2 - d.from.y;
            ny = d.from.x - ax - aw / 2;
        }
        const fall = phase == 'failed' ? Math.min(1, (now - d.fell) / FALL) ** 2 : 0;
        for (let r = d.count; r < total; r++) {
            const th = d.orbit[r * 3] + d.orbit[r * 3 + 2] * d.clock, rho = d.orbit[r * 3 + 1] * (1 + 0.1 * Math.sin(d.clock * 1.7 + r));
            let x = 0.5 + rho * Math.cos(th), y = 0.5 + rho * Math.sin(th);
            if (flying) {
                const t = now - d.born, u = (t - ((r * 7919) % STAGGER)) / FLIGHT;
                if (u < 1) {
                    // It bursts out of the drop point, then streams along an arc to its orbit.
                    const grow = Math.min(1, t / 160), out = (10 + ((r * 31) % 40)) * grow * (2 - grow), bend = 0.1 + (r % 7) * 0.035;
                    const sx = d.from.x + Math.cos(r * 2.4) * out, sy = d.from.y + Math.sin(r * 2.4) * out;
                    for (let q = 0; q < tail; q++) {
                        const v = Math.max(0, u - q * 0.05), e = v * v * (3 - 2 * v), s = Math.sin(v * Math.PI) * bend;
                        dot(skyDust[r % 3], (sx + (ax + x * aw - sx) * e + nx * s) * scale, (sy + (ay + y * ah - sy) * e + ny * s) * scale);
                    }
                    used = true;
                    continue;
                }
            }
            let ink = r % 3;
            const t0 = d.land[r];
            if (t0) {
                const at = d.cell[r], e = Math.max(0, Math.min(1, (now - t0) / SETTLE)) ** 2;
                x += (((at % n) + 0.5) / n - x) * e;
                y += ((((at / n) | 0) + 0.5) / n - y) * e;
            }
            else if (fall) {
                y += (0.97 - (r % 4) * (scale / bh) * (soft ? 2.4 : 1) - y) * fall;
                ink = 4;
            }
            dot(ps[ink], x * bw, y * bh);
        }
        fill(b, ps);
        return true;
    };
    const clock = ticker(stage, (now, dt) => {
        const still = stage.reduced();
        let moving = false;
        layer = null;
        preps = 4;
        // Many files in the air at once fly without tails.
        tail = flock > 8 ? 1 : 3;
        flock = 0;
        skyDust = paths();
        used = false;
        for (const d of dusts.values())
            moving = step(d, now, dt, still) || moving;
        sparks = sparks.filter((s) => {
            s.x += (s.vx * dt) / 1000;
            s.y += (s.vy * dt) / 1000;
            s.vx *= 0.94;
            s.vy *= 0.94;
            if (now > s.die)
                return false;
            dot(skyDust[s.ink], s.x * scale, s.y * scale);
            return true;
        });
        used ||= sparks.length > 0;
        if (used || inked)
            sky.clearRect(0, 0, sky.canvas.width, sky.canvas.height), fill(sky, skyDust);
        inked = used;
        return moving || used;
    });
    const sync = (item, from = null) => {
        let d = dusts.get(item.id);
        const still = stage.reduced(), now = performance.now();
        if (!d) {
            const root = div(item.art, 'fx-pt');
            const ctx = () => canvas(root).getContext('2d');
            const none = new Float32Array(0);
            d = { item, root, a: ctx(), b: ctx(), n: 0, cell: new Uint16Array(0), orbit: none, land: new Float64Array(0), rgba: new Uint32Array(0), src: null, of: null, clock: 0, mark: 0, count: 0, from: still ? null : from, born: now, fell: LONG_AGO, live: false, snap: true, done: false, dirty: true, stale: true };
            dusts.set(item.id, d);
            fit(d);
        }
        if (item.phase == 'failed' && d.root.dataset.p != 'failed')
            d.fell = still ? LONG_AGO : now;
        d.item = item;
        d.root.dataset.p = item.phase;
        d.root.classList.toggle('fx-go', !still);
        d.stale = true;
        clock.kick();
    };
    tune();
    return {
        drag(at) {
            if (!at || stage.reduced() || sparks.length > 160)
                return;
            const th = Math.random() * 7, v = 20 + Math.random() * 50;
            sparks.push({ x: at.x, y: at.y, vx: Math.cos(th) * v, vy: Math.sin(th) * v - 30, die: performance.now() + 300 + Math.random() * 500, ink: sparks.length % 3 });
            clock.kick();
        },
        add: sync,
        update: sync,
        remove(item) {
            const d = dusts.get(item.id);
            dusts.delete(item.id);
            if (!d)
                return;
            const gone = () => d.root.remove();
            if (stage.reduced())
                return gone();
            burst(item.art, -1, 24, performance.now());
            clock.kick();
            return d.root.animate({ opacity: [1, 0], transform: ['none', 'scale(.5)'] }, { duration: 220, easing: soft ? 'ease-in' : 'steps(5)', fill: 'forwards' }).finished.then(gone, gone);
        },
        refresh() {
            tune();
            for (const d of dusts.values())
                fit(d);
            clock.kick();
        },
        destroy() {
            clock.stop();
            sky.canvas.remove();
            for (const d of dusts.values())
                d.root.remove();
            dusts.clear();
        },
    };
};
