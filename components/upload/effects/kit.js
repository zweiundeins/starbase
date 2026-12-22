// Generated from kit.ts by `go tool task ts`: edit the TypeScript, not this file.
// What the effects share: a frame loop that sleeps, seeded noise, and a
// picture for every file, drawn from its name when it is not an image.
export const hash = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++)
        h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
};
// mulberry32
export const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const div = (parent, cls) => {
    const e = document.createElement('div');
    e.className = 'fx ' + cls;
    parent.append(e);
    return e;
};
export const canvas = (parent, cls = '') => {
    const e = document.createElement('canvas');
    e.className = 'fx ' + cls;
    parent?.append(e);
    return e;
};
export const rtl = (e) => getComputedStyle(e).direction === 'rtl';
// Every effect's stylesheet starts with this.
export const base = /* css */ `
.fx { position: absolute; pointer-events: none; }
@media (forced-colors: active) { .fx { display: none; } }
`;
// frame() says whether anything still moves. Off screen or in a hidden tab
// no frame runs, and the first one back draws the state as it is then.
export const ticker = (stage, frame) => {
    let raf = 0, seen = true, last = 0;
    const step = (now) => {
        raf = 0;
        const dt = last ? Math.min(50, now - last) : 16;
        last = 0;
        if (seen && !document.hidden && frame(now, dt))
            (last = now), (raf = requestAnimationFrame(step));
    };
    const kick = () => {
        raf ||= requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((es) => {
        seen = es[es.length - 1].isIntersecting;
        if (seen)
            kick();
    });
    io.observe(stage.host);
    document.addEventListener('visibilitychange', kick);
    return {
        kick,
        stop: () => {
            cancelAnimationFrame(raf);
            io.disconnect();
            document.removeEventListener('visibilitychange', kick);
        },
    };
};
// The largest centred square of an image, drawn over the whole of a canvas.
export const cover = (g, src, w = g.canvas.width, h = g.canvas.height) => {
    const s = Math.min(src.width, src.height * (w / h)), t = (s * h) / w;
    g.drawImage(src, (src.width - s) / 2, (src.height - t) / 2, s, t, 0, 0, w, h);
};
// A stand-in picture for a file without one, the same for the same file:
// a waveform for audio, a page for text, a block emblem for the rest.
// It is drawn on a 16 unit grid, so a 32px canvas gives pixel art.
export const sketch = (item, stage, size, flip) => {
    const c = canvas(null);
    c.width = c.height = size;
    const g = c.getContext('2d'), r = rng(hash(item.name + item.size)), u = size / 16;
    const ink = [stage.color('--sb-brand-light', '#B09AFF'), stage.color('--sb-accent', '#65BFFF'), stage.color('--sb-text-muted', '#7785A8')];
    const box = (x, y, w, h, col) => {
        g.fillStyle = col;
        const x0 = Math.round((flip ? 16 - x - w : x) * u), y0 = Math.round(y * u);
        g.fillRect(x0, y0, Math.round((flip ? 16 - x : x + w) * u) - x0, Math.round((y + h) * u) - y0);
    };
    box(0, 0, 16, 16, stage.color('--sb-surface-inset', '#0B1224'));
    if (/^audio/.test(item.type)) {
        for (let x = 1.5; x < 14; x += 1.5) {
            const h = 0.5 + r() * 2.5 + 3 * Math.sin((x / 16) * Math.PI) ** 2;
            box(x, 8 - h, 1, 2 * h, ink[x > 4 && x < 11 ? 0 : 1]);
        }
    }
    else if (/^text|pdf|doc|json|xml|^$/.test(item.type)) {
        box(3, 1.5, 10, 13, stage.color('--sb-surface-hover', '#1A2540'));
        box(4.5, 3, 3 + r() * 4, 1.5, ink[0]);
        for (let y = 5.5; y < 13; y += 1.5)
            box(4.5, y, y > 12 || r() < 0.2 ? 2 + r() * 3 : 5 + r() * 2, 0.75, ink[r() < 0.15 ? 1 : 2]);
    }
    else {
        for (let y = 0; y < 5; y++) {
            for (let x = 0; x < 3; x++) {
                const col = ink[r() < 0.6 ? 0 : 1];
                if (r() < 0.55)
                    box(3 + x * 2, 3 + y * 2, 2, 2, col), box(11 - x * 2, 3 + y * 2, 2, 2, col);
            }
        }
    }
    return c;
};
export const picture = (item, stage, size) => item.bitmap ?? sketch(item, stage, size, rtl(item.art));
