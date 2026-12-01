import { rocket } from 'datastar'

// The custom states of each element's ElementInternals: attachInternals() works
// once, and setup runs again when the element is re-attached. :state(closed) is
// styleable from the page, morph-proof, and survives a move.
const statesOf = new WeakMap()

// Pixel corners for the info light: notches every corner by p, a dot at 0.
const notch = (p, box = '') => `var(--_nc, polygon(${p} 0, calc(100% - ${p}) 0, calc(100% - ${p}) ${p}, 100% ${p}, 100% calc(100% - ${p}), calc(100% - ${p}) calc(100% - ${p}), calc(100% - ${p}) 100%, ${p} 100%, ${p} calc(100% - ${p}), 0 calc(100% - ${p}), 0 ${p}, ${p} ${p})${box})`
// Status glyphs on a 14px light, one letter per coordinate in px (a = 0), loops apart by a space.
// Each corner is two points: one at --sb-notch: 1, 1px apart along its edges (a smooth outline) at 0.
const glyph = (s) => `polygon(${s.split(' ').flatMap((l) => {
	const p = l.match(/../g).map((q) => [...q].map((c) => c.charCodeAt() - 97))
	const v = p.flatMap((q, i) => [p.at(i - 1), p[(i + 1) % p.length]].map((o) => q.map((x, k) => `calc(${x}px + ${Math.sign(o[k] - x)}px * (1 - var(--_notch)))`).join(' ')))
	return [...v, v[0]]
})})`

const styles = /* css */ `
:host {
	--_bg: var(--sb-surface-inset, #0B1224);
	--_border: var(--sb-border, #283552);
	--_text: var(--sb-text-1, #F3F4FA);
	--_muted: var(--sb-text-2, #AEBBDD);
	--_radius: var(--sb-radius, 8px);
	--_notch: var(--sb-notch, 1);
	display: block;
}
:host([hidden]) { display: none; }
/* At --sb-notch: 0 nothing is clipped, so a page's shadow or outline on a part shows. */
:host { --_nc: initial; }
@container style(--sb-notch: 0) { * { --_nc: none; } }
/* No gap left in a stack; !important beats a page's display rule. */
:host(:state(closed)) { display: none !important; }
.alert {
	/* info's tone; the other variants set theirs below. */
	--_tone: var(--sb-info, #65BFFF);
	display: grid;
	grid-template-columns: auto 1fr auto;
	align-items: start;
	gap: 0.625rem;
	padding: 0.75rem 0.875rem;
	border: 1px solid color-mix(in oklch, var(--_tone) 30%, var(--_border));
	border-radius: var(--_radius);
	background: linear-gradient(color-mix(in oklch, var(--_tone) 7%, transparent), transparent), var(--_bg);
	color: var(--_muted);
	/* Long URLs wrap instead of pushing the close button out. */
	overflow-wrap: anywhere;
	animation: in 180ms cubic-bezier(0.2, 0, 0, 1);
}
.success { --_tone: var(--sb-ok, #6EF59A); }
.warning { --_tone: var(--sb-warn, #F5C451); }
.danger { --_tone: var(--sb-danger, #F2777A); }
/* A pixel "status light" shaped per status: a dot, a check, "!" and a cross. */
.light {
	inline-size: 14px;
	block-size: 14px;
	margin-block-start: calc(0.3em - 1px);
	background: var(--_tone);
}
.info .light {
	box-sizing: border-box;
	padding: 2px;
	background-clip: content-box;
	clip-path: ${notch('calc(2px * var(--_notch))', ' content-box')};
	border-radius: calc(7px * (1 - var(--_notch)));
}
.success .light { clip-path: ${glyph('afcfchehejgjghihifkfkdmdmbobofmfmhkhkjijilglgnenelclcjaj')}; }
.warning .light { clip-path: ${glyph('fifajaji fkjkjofo')}; }
.danger .light { clip-path: ${glyph('aaeaecgcgeieickckaoaoememgkgkimimkokookokmimikgkgmemeoaoakckcieiegcgceae')}; }
/* Tones are fills, too light for text on light schemes: mixed toward the text
   in oklab, which keeps the hue (oklch rotates it). */
.heading { display: block; color: light-dark(color-mix(in oklab, var(--_tone) 70%, var(--_text)), var(--_tone)); font-weight: 700; }
.heading + .msg { margin-block-start: 0.15rem; }
.msg { font-size: 0.875rem; }
.close {
	all: unset;
	display: grid;
	place-items: center;
	inline-size: 1.75rem;
	block-size: 1.75rem;
	margin-block-start: -0.25rem;
	margin-inline-end: -0.375rem;
	border-radius: 4px;
	color: var(--_muted);
	cursor: pointer;
}
.close:hover { color: var(--_text); background: color-mix(in oklch, var(--_text) 8%, transparent); }
.close:focus-visible { outline: 2px solid var(--_tone); }
.close svg { inline-size: 1rem; block-size: 1rem; }
@keyframes in { from { opacity: 0; translate: 0 -4px; } }
@media (prefers-reduced-motion: reduce) { .alert { animation: none; } }
@media (forced-colors: active) { .light { forced-color-adjust: none; background: CanvasText; } }
`

rocket('sb-alert', {
	props: ({ bool, oneOf, string }) => ({
		// oneOf defaults to its first value, info.
		variant: oneOf('info', 'success', 'warning', 'danger').docs({ description: 'Tone of the message.' }),
		heading: string.trim.docs({ description: 'Bold first line.' }),
		closable: bool.docs({ description: 'Show a dismiss button.' }),
		dismissLabel: string.default('Dismiss').docs({ description: 'Accessible name of the dismiss button.' }),
		open: oneOf(true, false).docs({
			description: 'Shown. Any change the server makes to the attribute wins, over a dismissal too: open="false" hides it, open or no attribute shows it. Unchanged markup keeps a dismissal. From script: host.open, show(), hide().',
		}),
	}),
	manifest: {
		slots: [
			{ name: 'default', description: 'The message.' },
			{ name: 'icon', description: 'Replaces the status light, e.g. with an icon per variant. Mark it aria-hidden="true" when the text names the severity.' },
		],
		events: [{ name: 'sb-close', kind: 'event', bubbles: true, composed: true, description: 'The user pressed the close button (not sent for hide(), host.open or the server). No detail.' }],
	},
	setup: ({ action, adoptStyles, defineHostProp, emit, host, overrideProp, props }) => {
		adoptStyles(host, styles)
		let states = statesOf.get(host)
		const set = (open) => void states[open ? 'delete' : 'add']('closed')
		if (!states) {
			statesOf.set(host, (states = host.attachInternals().states))
			set(props.open)
			// The attribute is the server's word, so every change to it wins, over
			// a dismissal too (observeProps only fires when the decoded value
			// changes, and absent, "" and "true" all decode to true). A morph
			// writes only what differs, so markup sent again unchanged keeps a
			// dismissal. Unlike sb-details, a removed attribute counts: it means
			// the default, open (the Playground's switch shows it that way).
			// Observes for the element's lifetime, while moved or detached too.
			let served = host.getAttribute('open')
			new MutationObserver(() => served !== (served = host.getAttribute('open')) && set(props.open)).observe(host, { attributeFilter: ['open'] })
		}
		// Local: never reflected, so a morph can't undo it.
		overrideProp('open', () => !states.has('closed'), set)
		defineHostProp('show', { value: () => set(true) })
		defineHostProp('hide', { value: () => set(false) })
		action('close', () => {
			set(false)
			emit('sb-close')
		})
	},
	// The close icon's paths are bare lines, so there is nothing to fill.
	render: ({ html, props: { variant, heading, closable, dismissLabel } }) => html`
		<div class="alert ${variant}" part="alert" role="${variant === 'danger' || variant === 'warning' ? 'alert' : 'status'}">
			<slot name="icon"><span class="light" part="light light-${variant}" aria-hidden="true"></span></slot>
			<div>
				${heading ? html`<strong class="heading" part="heading">${heading}</strong>` : null}
				<div class="msg" part="message"><slot></slot></div>
			</div>
			${closable ? html`<button class="close" type="button" aria-label="${dismissLabel}" data-on:click="@close()"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg></button>` : null}
		</div>
	`,
})
