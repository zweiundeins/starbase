// Generated from reveal.ts by `go tool task ts`: edit the TypeScript, not this file.
// Pixel reveal: the preview is the progress bar. A scan line passes down the
// picture several times, and each pass leaves it twice as sharp.
import { base, canvas, cover, div, hash, picture, rng, ticker } from './kit.js';
export const css = base + /* css */ `
.fx-rv { inset: 0; overflow: hidden; border-radius: inherit; --_n: var(--sb-notch, 1); --_st: calc(1000 - 994 * var(--_n)); }
.fx-rv canvas { inset: 0; inline-size: 100%; block-size: 100%; transition: opacity .2s; }
.fx-rv[data-p=queued] canvas { opacity: .5; }
.fx-rv[data-p=paused] canvas { opacity: .7; }
.fx-rv::after {
	content: '';
	position: absolute;
	inset: 0;
	opacity: 0;
	background: linear-gradient(100deg, transparent 30%, var(--sb-text-1, #F3F4FA) 50%, transparent 70%);
}
.fx-go.fx-rv-in { animation: fx-rv-in .24s steps(var(--_st)); }
.fx-go[data-p=preparing] canvas { animation: fx-rv-wait .7s steps(var(--_st)) infinite alternate; }
.fx-go[data-p=failed] canvas { animation: fx-rv-jolt .3s steps(var(--_st)); }
.fx-go.fx-rv-done::after { animation: fx-rv-sheen .55s steps(calc(var(--_st) + 4)); }
@keyframes fx-rv-in { from { opacity: 0; transform: scale(.7); } }
@keyframes fx-rv-wait { from { opacity: .3; } to { opacity: .75; } }
@keyframes fx-rv-jolt { 20% { translate: -8%; } 50% { translate: 6%; } 80% { translate: -3%; } }
@keyframes fx-rv-sheen { from { opacity: .55; transform: translateX(-100%); } to { opacity: .55; transform: translateX(100%); } }
`;
export const create = (stage) => {
    const tiles = new Map();
    const small = canvas(null).getContext('2d');
    const paint = (t) => {
        const g = t.g, c = g.canvas, w = c.width, h = c.height, soft = !stage.notch(), d = devicePixelRatio;
        const src = (t.src ??= picture(t.item, stage, soft ? Math.min(w, h) : 32));
        const passes = Math.max(1, Math.min(5, Math.round(Math.log2(Math.min(w, h) / 4))));
        // Rows y0 to y1 at 4 << k blocks a row, or as sharp as the canvas after the last pass.
        const rows = (k, y0, y1) => {
            if (y1 <= y0)
                return;
            g.save();
            g.beginPath();
            g.rect(0, y0, w, y1 - y0);
            g.clip();
            if (k < passes) {
                const s = small.canvas;
                s.width = 4 << k;
                s.height = Math.max(1, Math.round((s.width * h) / w));
                small.imageSmoothingQuality = 'high';
                cover(small, src);
                g.imageSmoothingEnabled = soft;
                g.drawImage(s, 0, 0, w, h);
            }
            else {
                g.imageSmoothingEnabled = soft || src == t.item.bitmap;
                cover(g, src);
            }
            g.restore();
        };
        const at = t.p * passes, k = Math.min(passes - 1, Math.floor(at)), y = Math.round((at - k) * h);
        g.clearRect(0, 0, w, h);
        rows(k + 1, 0, y);
        rows(k, y, h);
        const held = t.phase == 'paused';
        if ((held || t.phase == 'uploading') && t.p > 0 && t.p < 1) {
            const line = Math.max(1, Math.round(d * (soft ? 1.5 : 2)));
            const ink = held ? stage.color('--sb-warn', '#F5C451') : stage.color('--sb-accent', '#65BFFF');
            g.fillStyle = ink;
            if (soft) {
                const glow = g.createLinearGradient(0, y - 14 * d, 0, y);
                glow.addColorStop(0, 'transparent');
                glow.addColorStop(1, ink);
                g.globalAlpha = 0.4;
                g.fillStyle = glow;
                g.fillRect(0, y - 14 * d, w, 14 * d);
            }
            else {
                for (let i = 3; i; i--)
                    (g.globalAlpha = 0.36 / i), g.fillRect(0, y - line * i * 2, w, line * 2);
            }
            g.globalAlpha = 1;
            g.fillStyle = ink;
            g.fillRect(0, y - line, w, line);
        }
        if (t.phase == 'failed') {
            // Slices of the picture slip sideways, the same ones every time.
            const r = rng(hash(t.item.id));
            for (let i = 0; i < 6; i++) {
                const sy = Math.round(r() * h), sh = Math.round(h * (0.04 + 0.1 * r()));
                g.drawImage(c, 0, sy, w, sh, Math.round((r() - 0.5) * w * 0.4), sy, w, sh);
            }
            g.globalAlpha = 0.34;
            g.fillStyle = stage.color('--sb-danger', '#F2777A');
            g.fillRect(0, 0, w, h);
            g.globalAlpha = 1;
        }
    };
    const clock = ticker(stage, (_now, dt) => {
        let moving = false;
        const still = stage.reduced(), ease = 1 - Math.exp(-dt / 130);
        for (const t of tiles.values()) {
            const to = t.phase == 'stored' ? 1 : t.item.progress, gap = to - t.p;
            if (!gap && !t.stale)
                continue;
            t.p = still || Math.abs(gap) < 0.004 ? to : t.p + gap * ease;
            t.stale = false;
            moving ||= t.p != to;
            paint(t);
        }
        return moving;
    });
    const fit = (t) => {
        const c = t.g.canvas, d = devicePixelRatio;
        c.width = Math.round(t.item.art.clientWidth * d) || 1;
        c.height = Math.round(t.item.art.clientHeight * d) || 1;
        t.src = null;
        t.stale = true;
    };
    const sync = (item) => {
        let t = tiles.get(item.id);
        if (!t) {
            const root = div(item.art, 'fx-rv fx-rv-in');
            t = { item, root, g: canvas(root).getContext('2d'), src: null, of: item.bitmap, p: item.phase == 'stored' ? 1 : 0, phase: item.phase, stale: true };
            tiles.set(item.id, t);
            fit(t);
        }
        else if (item.phase == 'stored' && t.phase != 'stored')
            t.root.classList.add('fx-rv-done');
        if (t.of != item.bitmap)
            (t.of = item.bitmap), (t.src = null);
        t.item = item;
        t.phase = t.root.dataset.p = item.phase;
        t.root.classList.toggle('fx-go', !stage.reduced());
        t.stale = true;
        clock.kick();
    };
    return {
        add: sync,
        update: sync,
        remove(item) {
            const t = tiles.get(item.id);
            tiles.delete(item.id);
            if (!t)
                return;
            const gone = () => t.root.remove();
            if (stage.reduced())
                return gone();
            return t.root
                .animate({ opacity: [1, 0], transform: ['none', 'scale(.7)'] }, { duration: 200, easing: stage.notch() ? 'steps(5)' : 'ease-in', fill: 'forwards' })
                .finished.then(gone, gone);
        },
        refresh() {
            for (const t of tiles.values())
                fit(t), t.root.classList.toggle('fx-go', !stage.reduced());
            clock.kick();
        },
        destroy() {
            clock.stop();
            for (const t of tiles.values())
                t.root.remove();
            tiles.clear();
        },
    };
};
