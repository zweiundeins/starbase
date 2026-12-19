package app_test

import (
	"bytes"
	"os"
	"strconv"
	"strings"
	"testing"

	"starbase/static"
)

// TestForRowsCompileOnce: a Rocket data-for compiles its rows' expressions once
// per component instance, not once per row (patches/rocket/0014): an instance
// with 40 rows compiles as many functions as one with 4. Its rows keep working:
// the item and the implicit index in data-text, template literals, data-attr
// objects, data-class, data-on with a local action, a nested loop that reads
// the outer row and one whose `i` shadows it, data-if in a row, and data-bind
// on a row's item; a reorder reuses the rows by position, a shrink removes
// rows without errors and a grow brings them back. The official build
// compiles once per row; on it the test checks that instead. With
// STARBASE_DATASTAR_BUNDLE=<file>, on that Datastar build.
func TestForRowsCompileOnce(t *testing.T) {
	forCompile(t)
}

// TestForRowsCompileOnceOnOfficialBundle is TestForRowsCompileOnce on the
// official Datastar + Rocket release.
func TestForRowsCompileOnceOnOfficialBundle(t *testing.T) {
	if os.Getenv("STARBASE_DATASTAR_BUNDLE") == "" {
		t.Setenv("STARBASE_DATASTAR_BUNDLE", officialBundle)
	}
	forCompile(t)
}

func forCompile(t *testing.T) {
	patched := true
	if p := os.Getenv("STARBASE_DATASTAR_BUNDLE"); p != "" {
		b, err := os.ReadFile(p)
		if err != nil {
			t.Fatal(err)
		}
		patched = bytes.Equal(b, static.Datastar())
	}
	copyRows(t, probeBundle(t, "/", strings.Replace(forCompileJS, "%PATCHED%", strconv.FormatBool(patched), 1), nil))
}

const forCompileJS = `
const PATCHED = %PATCHED%
const rows = []
const check = (step, got, want) => rows.push({ step, got: JSON.stringify(got), want: JSON.stringify(want) })
const settle = (ms = 60) => new Promise((r) => setTimeout(r, ms))
try {
	// Datastar compiles with the global Function, looked up on every call.
	const compiled = []
	const RealFunction = window.Function
	window.Function = new Proxy(RealFunction, {
		apply(target, self, args) { compiled.push(args.at(-1)); return Reflect.apply(target, self, args) },
		construct(target, args) { compiled.push(args.at(-1)); return Reflect.construct(target, args) },
	})
	const errors = []
	const consoleError = console.error
	console.error = (...a) => (errors.push(a.map(String).join(' ')), consoleError(...a))
	window.addEventListener('error', (e) => errors.push(String(e.message)))

	const picks = [], cells = []
	const { rocket } = await import('datastar')
	// Rocket's html tag reads its strings raw, so the template literal goes in as a value.
	const literal = '` + "`${i}:${r?.name}`" + `'
	rocket('forc-list', {
		props: ({ string }) => ({ items: string, notes: string }),
		renderOnPropChange: false,
		setup: ({ $$, action, observeProps, props }) => {
			$$.sel = ''
			const load = () => ($$.data = props.items, $$.notes = props.notes)
			observeProps(load)
			load()
			action('pick', (_, id, i) => ($$.sel = id, picks.push([id, i])))
			action('cell', (_, id, c, i, j) => cells.push([id, c, i, j]))
		},
		render: ({ html }) => html` + "`" + `
			<template data-for="r in JSON.parse($$data || '[]')">
				<div class="row" data-attr:data-id="r?.id" data-class:sel="$$sel === r?.id" data-on:click="@pick(r?.id, i)">
					<b class="name" data-text="${literal}"></b>
					<i class="attrs" data-attr="{title: 'row ' + r?.id, 'data-k': i}"></i>
					<template data-for="c, j in r?.cells">
						<span class="cell" data-text="r?.name + '.' + c + '@' + i + ',' + j" data-on:click="evt.stopPropagation(); @cell(r?.id, c, i, j)"></span>
					</template>
					<template data-for="tg in r?.tags"><em class="tag" data-text="tg + '#' + i"></em></template>
					<template data-if="r?.flag"><u class="flag" data-text="'F' + r?.id + '/' + i"></u></template>
				</div>
			</template>
			<template data-for="n, k in JSON.parse($$notes || '[]')">
				<p class="note"><input data-bind:n><span data-text="n + '/' + k" data-on:click="n = n + '!'"></span></p>
			</template>
		` + "`" + `,
	})

	const item = (id, name, flag = id % 2 === 1) => ({ id, name, cells: ['x', 'y', 'z'], tags: ['p', 'q'], flag })
	const list = (n) => Array.from({ length: n }, (_, k) => item(k + 1, String.fromCharCode(65 + (k % 26))))
	const make = async (items, notes = []) => {
		const el = document.createElement('forc-list')
		el.setAttribute('items', JSON.stringify(items))
		el.setAttribute('notes', JSON.stringify(notes))
		document.body.append(el)
		await settle(150)
		return el
	}
	const q = (el, s) => [...el.shadowRoot.querySelectorAll(s)]
	const texts = (el, s) => q(el, s).map((n) => n.textContent)

	// Compiles per instance: 4 rows against 40 of the same shape.
	const before = compiled.length
	const small = await make(list(4))
	const mid = compiled.length
	const large = await make(list(40))
	const ours = (from, to) => compiled.slice(from, to).filter((s) => s.includes('forc_list'))
	const smallCount = ours(before, mid).length
	const largeCount = ours(mid).length
	check('the 40 rows render', q(large, '.row').length, 40)
	check('their cells render', q(large, '.cell').length, 120)
	if (PATCHED) {
		check('40 rows compile as many functions as 4', largeCount, smallCount)
		check('rows share their compiled text', ours(mid).every((s) => !/\.row\d/.test(s)), true)
	} else {
		check('the official build compiles per row', largeCount > smallCount * 5, true)
	}
	small.remove()
	large.remove()
	await settle()

	const el = await make([item(1, 'A'), item(2, 'B'), item(3, 'C')], ['n0', 'n1'])
	const rowNodes = q(el, '.row')
	check('item and index, template literal', texts(el, '.name'), ['0:A', '1:B', '2:C'])
	check('data-attr on a row', q(el, '.row').map((r) => r.dataset.id), ['1', '2', '3'])
	check('data-attr object', q(el, '.attrs').map((n) => [n.title, n.dataset.k]), [['row 1', '0'], ['row 2', '1'], ['row 3', '2']])
	check('nested loop reads the outer row', texts(el, '.row:nth-of-type(2) .cell'), ['B.x@1,0', 'B.y@1,1', 'B.z@1,2'])
	check('a nested i shadows the outer one', texts(el, '.tag'), ['p#0', 'q#1', 'p#0', 'q#1', 'p#0', 'q#1'])
	check('data-if in a row', texts(el, '.flag'), ['F1/0', 'F3/2'])

	q(el, '.row')[1].click()
	await settle()
	check('data-on with a local action', picks, [[2, 1]])
	check('data-class follows', q(el, '.row').map((r) => r.classList.contains('sel')), [false, true, false])
	q(el, '.row')[2].querySelectorAll('.cell')[1].click()
	await settle()
	check('a nested data-on gets both rows', cells, [[3, 'y', 2, 1]])
	check('and stops the row click', picks.length, 1)

	el.setAttribute('items', JSON.stringify([item(3, 'C'), item(2, 'B'), { ...item(1, 'A'), cells: ['w'], flag: true }]))
	await settle()
	check('a reorder reuses the rows', q(el, '.row').every((r, k) => r === rowNodes[k]), true)
	check('and renders the new order', texts(el, '.name'), ['0:C', '1:B', '2:A'])
	check('data-attr after the reorder', q(el, '.row').map((r) => r.dataset.id), ['3', '2', '1'])
	check('a nested list shrinks', texts(el, '.row:nth-of-type(3) .cell'), ['A.w@2,0'])
	check('data-if after the reorder', texts(el, '.flag'), ['F3/0', 'F1/2'])
	check('data-class after the reorder', q(el, '.row').map((r) => r.classList.contains('sel')), [false, true, false])
	q(el, '.row')[0].click()
	await settle()
	check('a reused row clicks with its new item', picks.at(-1), [3, 0])

	el.setAttribute('items', JSON.stringify([item(9, 'Z', false)]))
	await settle()
	check('a shrink removes rows', texts(el, '.name'), ['0:Z'])
	check('and its data-if', texts(el, '.flag'), [])
	el.setAttribute('items', JSON.stringify([item(9, 'Z', true), item(8, 'Y'), item(7, 'X')]))
	await settle()
	check('a grow brings rows back', texts(el, '.name'), ['0:Z', '1:Y', '2:X'])
	check('with their cells', texts(el, '.row:nth-of-type(3) .cell'), ['X.x@2,0', 'X.y@2,1', 'X.z@2,2'])
	check('and data-if', texts(el, '.flag'), ['F9/0', 'F7/2'])
	q(el, '.row')[2].click()
	await settle()
	check('a new row clicks', picks.at(-1), [7, 2])

	check('data-bind on a row item', q(el, '.note input').map((n) => n.value), ['n0', 'n1'])
	const input = q(el, '.note input')[1]
	input.value = 'typed'
	input.dispatchEvent(new Event('input', { bubbles: true }))
	await settle()
	check('typing reaches the row reads', texts(el, '.note span'), ['n0/0', 'typed/1'])
	el.setAttribute('notes', JSON.stringify(['m0', 'm1', 'm2']))
	await settle()
	check('new notes reach the inputs', q(el, '.note input').map((n) => n.value), ['m0', 'm1', 'm2'])
	check('and the reads', texts(el, '.note span'), ['m0/0', 'm1/1', 'm2/2'])
	q(el, '.note span')[2].click()
	await settle()
	check('an expression assigns to a loop alias', texts(el, '.note span'), ['m0/0', 'm1/1', 'm2!/2'])

	// A copy made by component code carries the rewritten attributes but not the row keys.
	const copy = q(el, '.name')[0].cloneNode(true)
	copy.classList.replace('name', 'copy')
	el.shadowRoot.append(copy)
	await settle()
	check('a cloneNode() copy of a row element reads its row', texts(el, '.copy'), [texts(el, '.name')[0]])

	check('no errors', errors, [])
} catch (e) {
	rows.push({ step: 'run', error: String(e?.stack || e) })
}
await fetch('/__probe/result', { method: 'POST', body: JSON.stringify(rows) })
`
