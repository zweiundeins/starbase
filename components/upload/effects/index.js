// Generated from index.ts by `go tool task ts`: edit the TypeScript, not this file.
const effects = {};
// Starts the named effect in sb-upload's shadow root. live() turns false when
// the element is gone or another effect was chosen in the meantime.
export const start = async (name, host, view, live) => {
    const mod = await effects[name]?.();
    if (!mod || !live())
        return null;
    const $ = (s) => host.shadowRoot.querySelector(s);
    const token = (name) => getComputedStyle(host).getPropertyValue(name).trim();
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    // Any CSS colour as rgb(), read back from one pixel.
    const probe = document.createElement('canvas');
    probe.width = probe.height = 1;
    const pen = probe.getContext('2d', { willReadFrequently: true });
    $('.fx').textContent = mod.css;
    const fx = mod.create({
        host, view, zone: $('.zone'), layer: $('.layer'),
        reduced: () => calm.matches,
        notch: () => Number(token('--sb-notch') || 1),
        color: (name, fallback) => {
            pen.fillStyle = fallback;
            pen.fillStyle = token(name) || fallback;
            pen.clearRect(0, 0, 1, 1);
            pen.fillRect(0, 0, 1, 1);
            const [r, g, b] = pen.getImageData(0, 0, 1, 1).data;
            return `rgb(${r}, ${g}, ${b})`;
        },
    });
    const refresh = () => fx.refresh?.();
    const ro = new ResizeObserver(refresh);
    ro.observe($('.base'));
    const themes = new MutationObserver(refresh);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-sb-theme', 'data-sb-style', 'class', 'style'] });
    calm.addEventListener('change', refresh);
    const destroy = fx.destroy.bind(fx);
    fx.destroy = () => {
        ro.disconnect();
        themes.disconnect();
        calm.removeEventListener('change', refresh);
        destroy();
        $('.fx').textContent = '';
        $('.layer').replaceChildren();
    };
    return fx;
};
