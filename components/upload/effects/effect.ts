// The contract between sb-upload and its effects. An effect is decoration:
// the component shows and announces every state itself, so an effect that is
// missing, slow or switched off loses no information.

export type Phase = 'queued' | 'preparing' | 'uploading' | 'paused' | 'stored' | 'failed'

export type Item = {
	readonly id: string
	readonly name: string
	readonly type: string // MIME type, '' when unknown
	readonly size: number // bytes
	readonly phase: Phase
	readonly progress: number // 0 to 1, bytes the server has confirmed or is receiving
	readonly bitmap: ImageBitmap | null // a small preview of an image, at most 512px a side; owned by the component
	readonly tile: HTMLElement // the item's row, card or field
	readonly art: HTMLElement // the box inside the tile for the preview, position: relative; the effect may add children
}

export type Point = { readonly x: number; readonly y: number } // CSS px from the stage's top left corner

export type Stage = {
	readonly host: HTMLElement
	readonly view: 'list' | 'grid' | 'single'
	readonly zone: HTMLElement // the drop zone
	readonly layer: HTMLElement // covers the whole component: position: absolute, inset 0, pointer-events: none, aria-hidden
	readonly reduced: () => boolean // prefers-reduced-motion
	readonly notch: () => number // --sb-notch: 1 pixel look, 0 smooth
	readonly color: (token: string, fallback: string) => string // a theme token as a canvas-ready rgb() string, read now
}

export interface Effect {
	// Files are dragged over the component: where, or null when they left or were dropped.
	drag?(at: Point | null): void
	// A file joined. from is where it was dropped, null when picked, pasted or restored.
	add?(item: Item, from: Point | null): void
	// The phase, progress or bitmap changed.
	update?(item: Item): void
	// The file leaves; its tile goes when the promise settles, after 400 ms at most.
	remove?(item: Item): void | Promise<void>
	// The component changed size, or the theme or --sb-notch changed.
	refresh?(): void
	// Undo everything: listeners, frames, elements.
	destroy(): void
}

export type EffectModule = {
	readonly css: string // adopted into the component's shadow root while the effect runs
	readonly create: (stage: Stage) => Effect
}
