---
name: Data Table
tag: sb-data-table
category: data
summary: A table whose server sends only the rows in view, sorts them, and keeps the selection.
author: zweiundeins
tags: [table, grid, data grid, virtual scroll, sort, selection, server]
since: 2026-09-29
preview: |
  <sb-data-table label="Planets" style="inline-size: 100%" columns='[{"key":"name","label":"Planet"},{"key":"moons","label":"Moons","align":"end","width":"5rem"}]' rows='[{"id":"mercury","name":"Mercury","moons":0},{"id":"earth","name":"Earth","moons":1},{"id":"jupiter","name":"Jupiter","moons":95}]'></sb-data-table>
usage: |
  <sb-data-table label="Planets" columns='[{"key":"name","label":"Planet"},{"key":"moons","label":"Moons","align":"end"}]' rows='[{"id":"earth","name":"Earth","moons":1},{"id":"mars","name":"Mars","moons":2}]'></sb-data-table>
playground:
  attrs:
    columns: '[{"key":"name","label":"Name","sortable":true},{"key":"class","label":"Class","width":"6rem","sortable":true},{"key":"constellation","label":"Constellation","sortable":true},{"key":"magnitude","label":"Magnitude","align":"end","width":"7.5rem","sortable":true}]'
    "data-signals:_pgstars": '{rows: [], offset: 0, total: 0, sort: {key: "", dir: ""}}'
    data-attr: '{rows: JSON.stringify($_pgstars.rows), offset: $_pgstars.offset, total: $_pgstars.total, sort: JSON.stringify($_pgstars.sort)}'
    "data-on:sb-window": '@get(`/demo/data/rows?cells=rich&into=_pgstars&${new URLSearchParams(evt.detail)}`)'
    "data-on:sb-sort": '@get(`/demo/data/rows?cells=rich&into=_pgstars&${new URLSearchParams(evt.detail)}`)'
  style: "block-size: 18rem"
  props: {rowHeight: {min: 24, max: 64}}
  values: {selection: single, label: Star catalog}
  exclude: [offset, total, rowKey, buffer, confirm, name, hiddenColumns, widths, resizeHint, resetWidthsLabel, listSeparator, linksHint]
---

A table for rows the server keeps: a sticky header, sorting (on the server, or in the table when it has every row), row selection, and a virtual scroll the server drives. Cells can be links, carry a muted suffix, show as badges or hold several values; a column picker lets the user hide columns, `resizable` lets them resize columns, and exports come from the server, which has every row. The table asks for the rows in view (plus a buffer), the server sends that window, and a table of a million rows ships a few hundred of them.

The rows scroll in an [sb-virtual-scroll](/components/virtual-scroll), after the virtual scroll in Anders Murphy's [hyperlith](https://github.com/andersmurphy/hyperlith). Every row has the same height (`row-height`), so the scroll position alone tells which rows are in view. When the view comes halfway into the buffer, the table emits `sb-window` with the rows it wants; until they arrive, the rows it lacks show as placeholders.

## Examples

### 100,000 stars from the server

The first 100,000 stars of the site's made-up star catalog, stored in SQLite so the server can sort them (`/demo/data/rows`). Scroll, drag the scrollbar to the middle, click a header to sort, pick rows, hide columns, click a star's name, and download the table as CSV or JSON. The page never holds more than a few hundred rows:

1. On connect, and whenever the view needs rows it doesn't have, the table emits `sb-window` with `{offset, count}` and the order to send them in (`key`, `dir`).
2. A header click emits `sb-sort` with the order asked for (`key`, `dir`) and the window to answer with (`offset` 0, `count`).
3. Both run `@get('/demo/data/rows?…&into=_stars&cells=rich')`, and the server patches `$_stars` with `{rows, offset, total, sort}`. With `cells=rich`, its rows hold cell objects: the names are links, the distances carry their unit, and stars bright enough to see have a badge on their magnitude.
4. `data-attr` hands them back. A new `sort` scrolls to the top. Answers can land out of order: after a header click, the table takes rows only in the order it asked for, and drops late answers in the order it replaced.
5. A click on a name emits `sb-cell-activate`. The page cancels the link and shows the star instead: this is how a cell runs an action on the page.
6. The CSV and JSON buttons are the page's own, in the `toolbar` slot. They call `requestExport()`, the table emits `sb-export` with its order, the shown columns and the selection, and the page turns that into a download of `/demo/data/rows/export` (see [Exports](#exports)). A download link starts no navigation, so the page's streams stay open.

`data-indicator` sets `loading` while a request is in flight.

```html preview
<div data-signals="{_stars: {rows: [], offset: 0, total: 0, sort: {key: '', dir: ''}}, _loading: false, _picked: [], _star: ''}" style="display: grid; gap: 12px">
  <sb-data-table label="Star catalog" selection="multiple" column-picker style="block-size: 24rem"
    columns='[{"key":"name","label":"Name","sortable":true},{"key":"class","label":"Class","width":"6rem","sortable":true},{"key":"constellation","label":"Constellation","sortable":true},{"key":"distance","label":"Distance","align":"end","sortable":true},{"key":"magnitude","label":"Magnitude","align":"end","width":"7.5rem","sortable":true},{"key":"planets","label":"Planets","align":"end","width":"6rem"}]'
    data-attr="{rows: JSON.stringify($_stars.rows), offset: $_stars.offset, total: $_stars.total, sort: JSON.stringify($_stars.sort), loading: $_loading}"
    data-preserve-attr="rows offset total sort loading"
    data-indicator:_loading
    data-on:sb-window="@get('/demo/data/rows?into=_stars&cells=rich&' + new URLSearchParams(evt.detail))"
    data-on:sb-sort="@get('/demo/data/rows?into=_stars&cells=rich&' + new URLSearchParams(evt.detail))"
    data-on:sb-change="$_picked = evt.detail.value"
    data-on:sb-cell-activate="evt.preventDefault(); $_star = evt.detail.value"
    data-on:sb-export="Object.assign(document.createElement('a'), {href: '/demo/data/rows/export?' + new URLSearchParams({format: evt.detail.format, key: evt.detail.sort.key, dir: evt.detail.sort.dir, columns: evt.detail.columns, selected: evt.detail.selected}), download: ''}).click()">
    <button slot="toolbar" data-on:click="el.closest('sb-data-table').requestExport('csv')">CSV</button>
    <button slot="toolbar" data-on:click="el.closest('sb-data-table').requestExport('json')">JSON</button>
  </sb-data-table>
  <span>Selected: <b data-text="$_picked.join(', ') || 'nothing'"></b></span>
  <span>Star: <b data-text="$_star || 'click a name'"></b></span>
</div>
```

Without Datastar signals, the server can also render the element with the first window in its attributes (`rows`, `offset`, `total`, `sort`) and morph in the next ones. A table that arrives with the rows in view asks for nothing on connect.

### A small table

With all rows given and no `total`, the table has everything and never asks the server. A click on a sortable header sorts the rows right here, and the table still emits `sb-sort` for a page that wants to keep the choice.

```html preview
<sb-data-table label="Moons of Jupiter" selection="single" style="inline-size: min(100%, 30rem)"
  columns='[{"key":"name","label":"Moon","sortable":true},{"key":"radius","label":"Radius (km)","align":"end","sortable":true},{"key":"found","label":"Found","align":"end","width":"6rem","sortable":true}]'
  rows='[{"id":"io","name":"Io","radius":1821.6,"found":1610},{"id":"europa","name":"Europa","radius":1560.8,"found":1610},{"id":"ganymede","name":"Ganymede","radius":2634.1,"found":1610},{"id":"callisto","name":"Callisto","radius":2410.3,"found":1610},{"id":"amalthea","name":"Amalthea","radius":83.5,"found":1892}]'></sb-data-table>
```

### Rich cells

A value can be a cell object instead of a plain value: `{"value": 2634.1, "suffix": "km"}` shows the number with a muted unit after it and still sorts by the number, `href` makes the text a link, and `tone` shows it as a badge. The names link to Wikipedia, and the last row shows that a cell's text is only ever text, never markup:

```html preview
<sb-data-table label="Moons of Jupiter" selection="single" style="inline-size: min(100%, 34rem)"
  columns='[{"key":"name","label":"Moon","sortable":true},{"key":"radius","label":"Radius","align":"end","sortable":true},{"key":"group","label":"Group","width":"7rem","sortable":true}]'
  rows='[{"id":"io","name":{"value":"Io","href":"https://en.wikipedia.org/wiki/Io_(moon)"},"radius":{"value":1821.6,"suffix":"km"},"group":{"value":"Galilean","tone":"info"}},{"id":"europa","name":{"value":"Europa","href":"https://en.wikipedia.org/wiki/Europa_(moon)"},"radius":{"value":1560.8,"suffix":"km"},"group":{"value":"Galilean","tone":"info"}},{"id":"ganymede","name":{"value":"Ganymede","href":"https://en.wikipedia.org/wiki/Ganymede_(moon)"},"radius":{"value":2634.1,"suffix":"km"},"group":{"value":"Galilean","tone":"info"}},{"id":"callisto","name":{"value":"Callisto","href":"https://en.wikipedia.org/wiki/Callisto_(moon)"},"radius":{"value":2410.3,"suffix":"km"},"group":{"value":"Galilean","tone":"info"}},{"id":"amalthea","name":{"value":"Amalthea","href":"https://en.wikipedia.org/wiki/Amalthea_(moon)"},"radius":{"value":83.5,"suffix":"km"},"group":{"value":"Inner","tone":"neutral"}},{"id":"test","name":"<b>not bold</b>","radius":{"value":0.5,"suffix":"km"},"group":{"value":"Made up","tone":"warning"}}]'></sb-data-table>
```

### Several values in one cell

A value can also be a list: an array of plain values and cell objects, each shown as a cell of its own on one line. Here are a multi-select of weeks, the people responsible, and the Jira issues of each function, as a Confluence database has them. A list sorts by its first item (the weeks), or by its own `value` when it is an object with `items` (the issues, by their open work: 1 is to do, 3 is done). An empty list sorts last, like a missing value:

```html preview
<sb-data-table label="Functions" style="inline-size: min(100%, 46rem)"
  columns='[{"key":"name","label":"Function","sortable":true},{"key":"weeks","label":"Weeks","sortable":true},{"key":"owners","label":"Owners"},{"key":"issues","label":"Issues","width":"minmax(12rem, 1.5fr)","sortable":true}]'
  rows='[{"id":"billing","name":"Billing export","weeks":[{"value":"KW 51","tone":"info"},{"value":"KW 53","tone":"info"}],"owners":[{"value":"anna","text":"Anna Keller","href":"mailto:anna@example.com"},{"value":"ben","text":"Ben Okafor","href":"mailto:ben@example.com"}],"issues":{"value":2,"items":[{"value":"OPS-112","href":"https://example.com/browse/OPS-112","suffix":"Done"},{"value":"OPS-131","href":"https://example.com/browse/OPS-131","suffix":"In progress"}]}},{"id":"audit","name":"Login audit","weeks":[{"value":"KW 2","tone":"info"}],"owners":[{"value":"cleo","text":"Cleo Brandt","href":"mailto:cleo@example.com"}],"issues":{"value":1,"items":[{"value":"SEC-7","href":"https://example.com/browse/SEC-7","suffix":"To do"}]}},{"id":"archive","name":"Archive","weeks":[],"owners":"nobody yet","issues":{"value":3,"items":[{"value":"OPS-90","href":"https://example.com/browse/OPS-90","suffix":"Done"},{"value":"OPS-91","href":"https://example.com/browse/OPS-91","suffix":"Done"}]}}]'></sb-data-table>
```

Between the items a screen reader reads, and a copy holds, `list-separator` (", " by default), so the weeks read "KW 51, KW 53"; it doesn't show. A cell with several links tells a screen reader how to reach them (`links-hint`): F2 or Enter puts the focus on its first link, Tab and Shift+Tab move between them, and Escape goes back to the cell (see [Accessibility](#accessibility)). A click on the second owner emits `sb-cell-activate` with that owner's `value` and `index: 1`.

### Colours and icons

`hue` gives a cell its own colour: a number of degrees (taken mod 360), for values such as people or spaces that get the same colour wherever a page shows them. `symbol` draws an icon before the text: the id of a `<symbol>` in an `<svg slot="icons">` you put inside the table, and `symbolLabel` names it for screen readers when it means something (an issue's state). The sprite is never shown; the table copies its symbols in, again whenever it changes:

```html preview
<sb-data-table label="Issues" style="inline-size: min(100%, 36rem)"
  columns='[{"key":"issue","label":"Issue","width":"8rem","sortable":true},{"key":"summary","label":"Summary"},{"key":"assignee","label":"Assignee","width":"10rem","sortable":true}]'
  rows='[{"id":1,"issue":{"value":"SB-101","href":"https://example.com/browse/SB-101","symbol":"i-circle-dot","symbolLabel":"Open"},"summary":"Docking clamps report the wrong pressure","assignee":{"value":"Anna Meier","hue":212,"symbol":"i-user"}},{"id":2,"issue":{"value":"SB-102","href":"https://example.com/browse/SB-102","symbol":"i-circle-dot","symbolLabel":"Open"},"summary":"Star chart export misses the legend","assignee":{"value":"Luca Rossi","hue":28,"symbol":"i-user"}},{"id":3,"issue":{"value":"SB-97","href":"https://example.com/browse/SB-97","symbol":"i-check","symbolLabel":"Done"},"summary":"Airlock log rotates twice","assignee":{"value":"Mia Keller","hue":145,"symbol":"i-user"}}]'>
  <svg slot="icons">
    <symbol id="i-user" viewBox="0 0 16 16"><circle cx="8" cy="5" r="3"/><path d="M2 15c0-3.3 2.7-5 6-5s6 1.7 6 5z"/></symbol>
    <symbol id="i-circle-dot" viewBox="0 0 16 16"><path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 2a5 5 0 1 1 0 10A5 5 0 0 1 8 3z"/><circle cx="8" cy="8" r="2"/></symbol>
    <symbol id="i-check" viewBox="0 0 16 16"><path d="M6.5 11.6 2.9 8l1.4-1.4 2.2 2.2 5.2-5.2 1.4 1.4z"/></symbol>
  </svg>
</sb-data-table>
```

### Columns the user picks

With `column-picker`, a Columns button above the table opens a menu of every column, each with a checkbox. `hidden-columns` holds the keys of the columns not shown. It is view state, like a tree's expanded branches: the table works without anyone keeping it, and when the user changes it, the table emits `sb-columns` with the whole list. Here a page signal keeps it:

```html preview
<div data-signals="{_hidden: ['mass']}" style="display: grid; gap: 12px">
  <sb-data-table label="Planets" column-picker style="inline-size: min(100%, 40rem)"
    columns='[{"key":"name","label":"Planet"},{"key":"moons","label":"Moons","align":"end","width":"5rem"},{"key":"radius","label":"Radius","align":"end"},{"key":"mass","label":"Mass (Earths)","align":"end"},{"key":"day","label":"Day","align":"end"}]'
    rows='[{"id":"mercury","name":"Mercury","moons":0,"radius":{"value":2439.7,"suffix":"km"},"mass":0.055,"day":{"value":4222.6,"suffix":"h"}},{"id":"venus","name":"Venus","moons":0,"radius":{"value":6051.8,"suffix":"km"},"mass":0.815,"day":{"value":2802,"suffix":"h"}},{"id":"earth","name":"Earth","moons":1,"radius":{"value":6371,"suffix":"km"},"mass":1,"day":{"value":24,"suffix":"h"}},{"id":"mars","name":"Mars","moons":2,"radius":{"value":3389.5,"suffix":"km"},"mass":0.107,"day":{"value":24.7,"suffix":"h"}},{"id":"jupiter","name":"Jupiter","moons":95,"radius":{"value":69911,"suffix":"km"},"mass":317.8,"day":{"value":9.9,"suffix":"h"}}]'
    data-attr:hidden-columns="JSON.stringify($_hidden)" data-preserve-attr="hidden-columns"
    data-on:sb-columns="$_hidden = evt.detail.hidden"></sb-data-table>
  <span>Hidden: <b data-text="$_hidden.join(', ') || 'nothing'"></b></span>
</div>
```

A server that should remember the choice posts `sb-columns` as a command and keeps the list as a session preference, so the next page renders it into `hidden-columns`. A new list from the server wins over the user's, the same list again leaves it alone, and `el.hiddenColumns` reads or sets the list on the page without an event. At least one column always shows: the menu won't hide the last one, and a list that hides every column still shows the first.

### Columns the user resizes

With `resizable`, each header has a grip at its end: drag it, or double-click it to fit the column. `widths` holds the user's widths, `{key: px}`, and the table emits `sb-column-widths` with the whole map once per change, at the end of a drag. It is view state like `hidden-columns`, kept here in a page signal as a JSON string: assigning an object to a signal merges into it, and the menu's "Reset column widths" sends `{}`.

```html preview
<div data-signals="{_wide: {rows: [], offset: 0, total: 0, fit: {}}, _widths: '{}'}" style="display: grid; gap: 12px">
  <sb-data-table label="Star catalog" resizable column-picker style="block-size: 20rem"
    data-attr="{columns: JSON.stringify(['name', 'constellation', 'distance', 'magnitude'].map((key) => ({key, fit: $_wide.fit[key]}))), rows: JSON.stringify($_wide.rows), offset: $_wide.offset, total: $_wide.total, widths: $_widths}"
    data-preserve-attr="columns rows offset total widths"
    data-on:sb-window="@get('/demo/data/rows?into=_wide&cells=rich&' + new URLSearchParams(evt.detail))"
    data-on:sb-column-widths="$_widths = JSON.stringify(evt.detail.widths)"></sb-data-table>
  <span>Widths: <b data-text="$_widths"></b></span>
</div>
```

A new `widths` from the server wins, the same one again keeps the user's, and `el.widths` reads or sets the map without an event; a server that keeps it posts `sb-column-widths` as a command, like `sb-columns`. Widths go by key, so a hidden column has its width again when it shows.

A fit never makes a column narrower than its header. A table that holds only a window can't measure the rest, so the server sends each column's `fit` for the whole result. Here SQLite finds each column's longest value:

```go source=internal/queries/demo_stars.go#Reader.DemoStarLongest
// DemoStarLongest scans the catalog for its longest values.
func (r *Reader) DemoStarLongest(ctx context.Context) (DemoStarLongest, error) {
	var l DemoStarLongest
	err := r.tx.QueryRowContext(ctx, `SELECT coalesce(max(length(name)), 0), coalesce(max(length(class)), 0), coalesce(max(length(constellation)), 0),
		coalesce(max(distance), 0), coalesce(min(magnitude), 0), coalesce(max(magnitude), 0), coalesce(max(planets), 0) FROM demo_stars`).
		Scan(&l.Name, &l.Class, &l.Constellation, &l.Distance, &l.MagnitudeMin, &l.MagnitudeMax, &l.Planets)
	return l, err
}
```

`demoStarFits` turns them into widths at 8.4 px a character, JetBrains Mono's width at 14 px, plus the padding, unit and badge: exact in a monospace font, an estimate in others.

```go source=internal/web/demo_data.go#demoStarFits
// demoStarFits are sb-data-table's fit widths for the catalog's columns, in
// px: the most characters a column's values take as the table formats them
// (numbers with grouping and up to three decimals), at 8.4 px each, plus the
// cell's padding. The site's table text is JetBrains Mono at 14 px, whose
// every character is 0.6 em wide, so this is exact there and an estimate in
// other fonts. Rich cells add the distance's unit and the magnitude's badge.
func demoStarFits(l queries.DemoStarLongest, rich bool) map[string]int {
	const char, em, pad = 8.4, 14.0, 24 + 1
	width := func(chars int, extra float64) int { return int(math.Ceil(float64(chars)*char+extra)) + pad }
	number := func(v float64) int { // "-12,345.678"
		n := len(strconv.Itoa(int(math.Abs(v))))
		n += (n-1)/3 + 4
		if v < 0 {
			n++
		}
		return n
	}
	unit, badge := 0.0, 0.0
	if rich {
		unit, badge = 2*char+0.35*em, 0.8*em+2 // "ly" after a 0.35em margin; a badge's padding and border
	}
	return map[string]int{
		"name":          width(l.Name, 0),
		"class":         width(l.Class, 0),
		"constellation": width(l.Constellation, 0),
		"distance":      width(number(l.Distance), unit),
		"magnitude":     width(max(number(l.MagnitudeMin), number(l.MagnitudeMax)), badge),
		"planets":       width(len(strconv.Itoa(l.Planets)), 0),
	}
}
```

Without `fit`, the table measures the rows at hand.

## Server side

The handler behind the first example is Go with the [Datastar SDK](https://data-star.dev/reference/sdks); any SDK works the same way. It reads the window and the order from the query, and `demoAnswer` patches the signal named by `into` (it also serves plain JSON and the demo's `delay`). The answer carries the order it used, so the header shows what the rows are, not what was clicked. With `cells=rich`, each star goes through `demoStarCells` (below, with the export), which turns it into cell objects:

```go source=internal/web/demo_data.go#Server.demoRows,Server.demoAnswer
// demoRows answers a table's window and sort requests (sb-data-table's
// sb-window and sb-sort) with ?count= stars from ?offset= (at most 500) in the
// order asked for (?key=, ?dir=), and says which order it used. With
// &cells=rich, the rows hold cell objects (demoStarCells). fit is each
// column's width for the whole catalog (demoStarFit).
func (s *Server) demoRows(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	offset, _ := strconv.Atoi(q.Get("offset"))
	count, err := strconv.Atoi(q.Get("count"))
	if err != nil {
		count = 100
	}
	offset, count = max(offset, 0), min(max(count, 1), 500)
	key, dir := q.Get("key"), q.Get("dir")
	if !queries.DemoStarSortable(key) {
		key, dir = "", ""
	} else if dir != "desc" {
		dir = "asc"
	}
	var stars []demo.Star
	var total int
	if err := s.q.View(r.Context(), func(rd *queries.Reader) (err error) {
		stars, total, err = rd.DemoStars(r.Context(), key, dir == "desc", offset, count)
		return
	}); err != nil {
		s.fail(w, r, err)
		return
	}
	window := map[string]any{"rows": stars, "offset": offset, "total": total, "sort": map[string]string{"key": key, "dir": dir}, "fit": s.demoStarFit(r.Context(), total, q.Get("cells") == "rich")}
	if q.Get("cells") == "rich" {
		rows := make([]map[string]any, len(stars))
		for i, st := range stars {
			rows[i] = demoStarCells(st)
		}
		window["rows"] = rows
	}
	s.demoAnswer(w, r, "_rows", window, window)
}

// demoAnswer writes the list as JSON, or patches it into the requested signal.
func (s *Server) demoAnswer(w http.ResponseWriter, r *http.Request, defaultSignal string, list, patch any) {
	w.Header().Set("Access-Control-Allow-Origin", "*") // public; used from the playground sandbox
	if !demoWait(r) {
		return
	}
	// Datastar's own requests accept JSON too: they always get the patch.
	if r.Header.Get("Datastar-Request") == "" && strings.Contains(r.Header.Get("Accept"), "application/json") {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "public, max-age=300")
		json.NewEncoder(w).Encode(list)
		return
	}
	into := r.URL.Query().Get("into")
	if into == "" {
		into = defaultSignal
	}
	if !signalNameRe.MatchString(into) {
		http.Error(w, "into must be a signal name", http.StatusBadRequest)
		return
	}
	js, err := json.Marshal(map[string]any{into: patch})
	if err != nil {
		s.fail(w, r, err)
		return
	}
	// Through lith's sse, which compresses: the edge leaves text/event-stream to it.
	if stream, err := sse.Open(w, r, sse.Options{}); err == nil {
		stream.CloseWith(sse.PatchSignals(js, false))
	}
}
```

The query asks SQLite for one window in one order. Every sortable column has an index, and the id breaks ties, so the windows of one order fit together. `OFFSET` walks the index: the last window of 100,000 rows takes about a millisecond.

```go source=internal/queries/demo_stars.go#starOrder,starOrderBy,Reader.DemoStars
// starOrder maps a sort key of the star catalog to its column: the class
// sorts by temperature.
var starOrder = map[string]string{
	"name": "name", "class": "temp", "constellation": "constellation",
	"distance": "distance", "magnitude": "magnitude",
}

// starOrderBy is the ORDER BY for sort (a key of starOrder, else the
// catalog's own order). Ties go in id order (the indexes hold it), so every
// window of one order fits the next.
func starOrderBy(sort string, desc bool) string {
	col, dir := starOrder[sort], " ASC"
	if col == "" {
		col = "id"
	}
	if desc {
		dir = " DESC"
	}
	return col + dir + ", id" + dir
}

// DemoStars returns up to count stars from offset, sorted by sort (a key of
// starOrder, else the catalog's own order), and how many stars there are.
func (r *Reader) DemoStars(ctx context.Context, sort string, desc bool, offset, count int) ([]demo.Star, int, error) {
	var total int
	if err := r.tx.QueryRowContext(ctx, `SELECT count(*) FROM demo_stars`).Scan(&total); err != nil {
		return nil, 0, err
	}
	rows, err := r.tx.QueryContext(ctx, `SELECT id, name, class, temp, constellation, distance, magnitude, planets FROM demo_stars
		ORDER BY `+starOrderBy(sort, desc)+` LIMIT ? OFFSET ?`, count, offset)
	if err != nil {
		return nil, 0, err
	}
	defer rows.Close()
	out := []demo.Star{}
	for rows.Next() {
		var s demo.Star
		if err := rows.Scan(&s.ID, &s.Name, &s.Class, &s.Temp, &s.Constellation, &s.Distance, &s.Magnitude, &s.Planets); err != nil {
			return nil, 0, err
		}
		out = append(out, s)
	}
	return out, total, rows.Err()
}
```

### Exports

A page puts its own export buttons in the `toolbar` slot, and they call the table's `requestExport(format)` (`csv` by default), which emits `sb-export` with `{name, format, sort, columns, selected}`: the order on screen, the keys of the shown columns in their order, and the user's selection. The table never builds a file and never asks for the rows: the server has them. The page turns the event into a download of `/demo/data/rows/export`, which checks every parameter, is rate limited (per session, three downloads in a row, then one every five seconds; the whole server streams at most two at a time), and streams the file. The whole catalog is 100,000 rows; it goes out compressed, and the browser never holds more than the window it shows. `demoStarCells` is the rich rows' shape from the first example:

```go source=internal/web/demo_data.go#Server.demoRowsExport,demoStarCells
// demoRowsExport answers sb-data-table's sb-export with a download of the star
// catalog: ?format=csv or json, in the order asked for (?key=, ?dir=), the
// ?columns= in their order (default: all), and with ?selected= only those
// stars (at most 1000 ids). The rows stream from one read transaction, so the
// whole catalog never sits in memory, and go out compressed.
func (s *Server) demoRowsExport(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	format := q.Get("format")
	if format != "csv" && format != "json" {
		http.Error(w, "format must be csv or json", http.StatusBadRequest)
		return
	}
	key, dir := q.Get("key"), q.Get("dir")
	if !queries.DemoStarSortable(key) {
		key, dir = "", ""
	} else if dir != "desc" {
		dir = "asc"
	}
	columns := demoStarColumns
	if c := q.Get("columns"); c != "" {
		columns = strings.Split(c, ",")
		for i, k := range columns {
			if !slices.Contains(demoStarColumns, k) {
				http.Error(w, "unknown column "+strconv.Quote(k), http.StatusBadRequest)
				return
			}
			if slices.Contains(columns[:i], k) {
				http.Error(w, "column "+strconv.Quote(k)+" twice", http.StatusBadRequest)
				return
			}
		}
	}
	var ids []int
	if sel := q.Get("selected"); sel != "" {
		list := strings.Split(sel, ",")
		if len(list) > 1000 {
			http.Error(w, "at most 1000 selected ids", http.StatusBadRequest)
			return
		}
		for _, v := range list {
			id, err := strconv.Atoi(v)
			if err != nil {
				http.Error(w, "selected must be ids", http.StatusBadRequest)
				return
			}
			ids = append(ids, id)
		}
	}
	now := time.Now()
	if !s.exportLimitIP.Allow(edge.ClientKey(r), 1, now) || !s.exportLimit.Allow(edge.SessionID(r.Context()), 1, now) {
		w.WriteHeader(http.StatusTooManyRequests)
		return
	}
	// A download holds a read connection until it ends: slow ones must not
	// take them all from the pages, and one that stalls for a minute ends.
	select {
	case s.exports <- struct{}{}:
		defer func() { <-s.exports }()
	default:
		w.Header().Set("Retry-After", "5")
		w.WriteHeader(http.StatusServiceUnavailable)
		return
	}
	rc := http.NewResponseController(w)
	rc.SetWriteDeadline(time.Now().Add(time.Minute))

	h := w.Header()
	h.Set("Access-Control-Allow-Origin", "*") // public; used from the playground sandbox
	h.Set("Cache-Control", "public, max-age=300")
	h.Set("Content-Disposition", `attachment; filename="stars.`+format+`"`)
	// Each star is written as it comes from the cursor.
	var write func(demo.Star) error
	var end func() error
	if format == "csv" {
		h.Set("Content-Type", "text/csv; charset=utf-8")
		cw := csv.NewWriter(w)
		cw.Write(columns)
		row := make([]string, len(columns))
		write = func(st demo.Star) error {
			for i, k := range columns {
				switch v := demoStarField(st, k).(type) {
				case float64:
					row[i] = strconv.FormatFloat(v, 'f', -1, 64) // 1234567, never 1.234567e+06
				default:
					row[i] = fmt.Sprint(v)
				}
			}
			return cw.Write(row)
		}
		end = func() error { cw.Flush(); return cw.Error() }
	} else {
		h.Set("Content-Type", "application/json")
		bw := bufio.NewWriter(w)
		bw.WriteString("[")
		sep := ""
		write = func(st demo.Star) error {
			obj := []byte(sep + "{")
			for i, k := range columns {
				if i > 0 {
					obj = append(obj, ',')
				}
				v, err := json.Marshal(demoStarField(st, k))
				if err != nil {
					return err
				}
				obj = append(append(strconv.AppendQuote(obj, k), ':'), v...)
			}
			sep = ",\n"
			_, err := bw.Write(append(obj, '}'))
			return err
		}
		end = func() error { bw.WriteString("]\n"); return bw.Flush() }
	}
	n := 0
	err := s.q.View(r.Context(), func(rd *queries.Reader) error {
		return rd.EachDemoStar(r.Context(), key, dir == "desc", ids, func(st demo.Star) error {
			if n++; n%1000 == 0 {
				rc.SetWriteDeadline(time.Now().Add(time.Minute))
			}
			return write(st)
		})
	})
	if err == nil {
		err = end()
	}
	if err != nil {
		// A file cut short must not look complete: the download fails instead.
		if r.Context().Err() == nil {
			s.log.Error("export failed", "err", err)
		}
		panic(http.ErrAbortHandler)
	}
}

// demoStarCells is a star as sb-data-table's cell objects: the name links to
// the star (an in-page link the demo cancels, to run an action instead), the
// distance carries its unit, and the magnitude of a star the naked eye can see
// (6 or brighter) shows as a badge.
func demoStarCells(st demo.Star) map[string]any {
	var magnitude any = st.Magnitude
	if st.Magnitude <= 6 {
		magnitude = map[string]any{"value": st.Magnitude, "tone": "info"}
	}
	return map[string]any{
		"id":            st.ID,
		"name":          map[string]any{"value": st.Name, "href": "#star-" + strconv.Itoa(st.ID)},
		"class":         st.Class,
		"temp":          st.Temp,
		"constellation": st.Constellation,
		"distance":      map[string]any{"value": st.Distance, "suffix": "ly"},
		"magnitude":     magnitude,
		"planets":       st.Planets,
	}
}
```

It reads the stars from a cursor in the same order as the windows, so the file has the order the table shows:

```go source=internal/queries/demo_stars.go#Reader.EachDemoStar
// EachDemoStar calls fn with every star in the order DemoStars gives them, or
// only with the stars whose id is in ids, and stops at fn's first error. The
// rows stream from the cursor: a whole export never sits in memory.
func (r *Reader) EachDemoStar(ctx context.Context, sort string, desc bool, ids []int, fn func(demo.Star) error) error {
	where, args := "", make([]any, len(ids))
	if len(ids) > 0 {
		ctx = sqlite.Uncached(ctx) // a text per length of the list
		where = ` WHERE id IN (?` + strings.Repeat(", ?", len(ids)-1) + `)`
		for i, id := range ids {
			args[i] = id
		}
	}
	rows, err := r.tx.QueryContext(ctx, `SELECT id, name, class, temp, constellation, distance, magnitude, planets FROM demo_stars`+where+`
		ORDER BY `+starOrderBy(sort, desc), args...)
	if err != nil {
		return err
	}
	defer rows.Close()
	for rows.Next() {
		var s demo.Star
		if err := rows.Scan(&s.ID, &s.Name, &s.Class, &s.Temp, &s.Constellation, &s.Distance, &s.Magnitude, &s.Planets); err != nil {
			return err
		}
		if err := fn(s); err != nil {
			return err
		}
	}
	return rows.Err()
}
```

A cell with several values is one field of the file: the server joins the items' texts with ", " (the star catalog has no lists). A real server should also neutralise text cells that start with `=`, `+`, `-` or `@` (for example with a leading `'`), or a spreadsheet that opens the CSV may run them as formulas. The star catalog has no text like that.

## With commands

Give it a `name` and a `selection`, and it emits `sb-change` with `{ name, value }` (an array of row keys) when the selection changes: ready to post as a command. With `confirm`, it sets `:state(pending)` until the server's re-rendered `selected` matches, and `revert()` goes back to the server's selection when a command never reaches the server (an error status, or `retries-failed`). See [Commands and components](/contribute#commands-and-components).

A new `selected` from the server always wins, and `selected="[]"` clears it. Markup re-sent with the same `selected` leaves the user's selection alone. The order (`sort`) is not part of the value: it only ever comes from the server. Neither are `hidden-columns` and `widths`: they are view state with their own events (`sb-columns`, `sb-column-widths`), never pending, and `revert()` leaves them as they are.

**Refusals without page code:** give it `rev`, a number the server bumps with every command it answers for this field, applied or refused (a counter in the tab's state will do; templ: `Rev: sb.Int(n)`). A new `rev` makes the server's `selected` win even when it is unchanged, so a refused selection goes back and `:state(pending)` ends, without a `revert()` from the page; the same `rev` again changes nothing. When both change in one morph, the new selection applies once. `hidden-columns` and `widths` are view state: `rev` leaves them. The page's op ids (see [Commands and components](/contribute#commands-and-components)) do the same for every component; `rev` needs nothing on the page. `rev` only helps where the server renders the outcome into this element's own frame. A view rendered once for every tab, and an outcome no command records (a rate limit, a failed request, being offline), need `revert()` instead: see [When `rev` is enough](/contribute#when-rev-is-enough).

**Pending from the page:** `pending` is the page's word that a command is on its way. While the attribute is there, the component has `:state(pending)` and `aria-busy` (on its ElementInternals, so morphs keep them), whatever `confirm` says: `data-attr:pending="$_saving"`, with a signal the page sets when it sends and the server's answer clears. The two add up: removing `pending` leaves an unconfirmed edit pending, and `revert()` leaves the page's `pending`. In a region the server morphs, a signal-driven `pending` needs `data-preserve-attr="pending"`.

## Columns and rows

- `columns`: `[{key, label?, width?, align?, sortable?, resizable?, min?, fit?}]`. `width` is a CSS grid track (`"8rem"`, `"minmax(4rem, 2fr)"`, a number for px; default `minmax(6rem, 1fr)`). Widths whose minimum is a length keep the columns steady while rows come and go; a table wider than its box scrolls sideways. The header and every row are grids of their own, so `ch` and `em` resolve in each row's font: give header text its font, size or weight through `::part(column)`, never `::part(header)`, or the header's columns drift away from the rows'. `align` is `start`, `center` or `end`.
- `rows`: objects keyed by column. Numbers show in the reader's format (`4,242.5`), everything else as text. The field named by `row-key` (default `id`) identifies a row.
- A value can also be a cell object, `{value, text?, suffix?, href?, tone?, hue?, symbol?, symbolLabel?, title?}`:
  - `value` is the raw value: the sort key, what `sb-cell-activate` reports, and the text when there is no `text` (formatted like a plain value).
  - `text` is shown instead of the formatted `value`, and `suffix` after it in a muted colour (the table adds the space).
  - `href` makes the text a link, but only when it resolves (against the page's URL) to `http:`, `https:` or `mailto:`. Anything else, such as `javascript:` or `data:`, shows plain text.
  - `tone` shows the text as a badge: `info`, `success`, `warning`, `danger` or `neutral`. Any other tone is ignored.
  - `hue` shows it as a badge in that hue: a number of degrees, rounded and taken mod 360 (`-30` is `330`). Anything but a finite number is ignored, and a `tone` wins over a `hue`. The colours are `oklch()` from the hue and four tokens (see [Styling](#styling)).
  - `symbol` draws an icon before the text, inside the badge or link: the id of a `<symbol>` in the `<svg slot="icons">` inside the table. Only a bare id (letters, digits, `_` and `-`) is taken; `#i-user` or a URL is ignored. The icon is 1em square in the text's colour (`fill: currentColor`). An id the sprite lacks leaves an empty space of that size.
  - `symbolLabel` is the icon's name for screen readers, as visually hidden text before the cell's text ("Open SB-101"). Without it the icon is decorative.
  - `title` is the text's native tooltip. It is only a supplement: it never shows on keyboard focus or on a touch screen, so nothing should be only there.
  - Nothing in a cell is ever read as HTML: `<b>` stays the text `<b>`. Other fields are ignored, and a row's key may be a cell object too (its `value` is the key).
- A value can be a list of several values: an array of scalars and cell objects (`["KW 51", "KW 53"]`), or a cell object with `items` (`{"value": 2, "items": [...]}`), whose `value` is only its sort key. Each item shows as a cell would, on one line with a small gap; an array inside the list is taken apart once, and anything deeper shows as text. The whole cell is clipped and peeks like long text. Without a `value`, a list sorts by its first item, and an empty list sorts last. As the `row-key` field, an array stays the text of its items joined with commas (`"a,b"`), as before: a key should be a single value. templ: `sb.Cells{…}` or `sb.Cell{Value: 2, Items: …}`.
- A click or middle click on a link, or Enter on its cell, emits `sb-cell-activate` with `{key, column, value, index, href}`: in a list, `value` is the item's and `index` its position in the cell (0 for a single value). It is cancelable: a listener that calls `preventDefault()` stops the navigation (a middle click then opens no tab) and can run an action instead, such as `data-on:sb-cell-activate="evt.detail.column === 'ip' && (evt.preventDefault(), @post('/ip-info?ip=' + encodeURIComponent(evt.detail.value)))"`. A click on a link doesn't select the row.
- `offset` is the index of the first row in `rows`, and `total` the number of rows there are. Without `total`, the table has what it was given.
- Sorting: a table that holds every row (`offset` 0, and no `total` or one no larger than the rows given) sorts them itself when a sortable header is clicked. Numbers sort by value, text in the reader's order (with numbers inside it by value, so "Io 2" comes before "Io 10"), and missing values last. A cell object sorts by its `value`, else its `text`. It still emits `sb-sort`, a new `sort` from the server wins, and rows the server sends in are sorted the same way, so their order doesn't jump. A table that holds only a window asks, and the server sends the rows in the new order.
- `row-height` is fixed (default `36` px), and `buffer` (default `4000` px of rows) is how much the table keeps ready above and below the view.
- A server that sends fewer rows than asked for (a cap) still fills the view: the table then asks for windows that fit the cap.
- Resizing (`resizable`, see [above](#columns-the-user-resizes)): per column, `resizable: false`, `min` (px, default `40`) and `fit` (px). A fit is never narrower than the header nor wider than 2000 px.
- A cell too narrow for its text ends in an ellipsis. Pointed at or focused, it shows the whole text over its neighbours, without changing the row's height or the table's scroll size; a cell in the last column grows toward the start. Only clipped cells do this. When the keyboard focus is on a cell whose text runs past the table's visible edge even then, the whole text shows wrapped in an overlay below the cell (above it near the bottom of the window), at most as wide as the table or 40 characters. It is a copy for the eyes (screen readers read the cell itself), it closes on Escape (which leaves the focus where it is), when the focus moves, on a scroll and when the rows change, and it never opens on hover or for a cell with a link, so it never covers what a pointer aims at.
- Browsers cap how tall an element can be, Firefox at about 17.9 million px (Chrome and Safari at about 33.5 million). Keep rows × `row-height` under that: 100,000 rows of 36 px are 3.6 million px.

## Forms

`sb-data-table` is not a form-associated element: a `<form>` doesn't submit its selection, and `FormData` and Datastar's `contentType: 'form'` don't see it. Send the selection as a command instead: `sb-change` carries `{ name, value }` (see [With commands](#with-commands)).

## Text and language

Every text it shows or reads out is a prop with an English default, so a page in another language sets them all. `{name}` in a text stands for a value it fills in.

- `label`: "Table", the table's name.
- `columns-label`: "Columns", `reset-widths-label`: "Reset column widths", `resize-hint`: "Drag to resize, double-click to fit".
- `list-separator`: ", ", read out and copied between the items of a cell with several values (not shown). `links-hint`: "{count} links, F2 or Enter to choose", the description of a cell with several links.
- Numbers in cells are formatted, and the rows sorted, with `Intl` in the element's language: the nearest `lang` attribute (inside another component, the page's), else the browser's.

## Styling

Style it from your page's CSS, without changing the component or importing anything into it. Custom properties, inherited properties and `::part()` all reach into its shadow root.

- **Size:** it fills the width it is given and is at most `24rem` tall; set `block-size` or `max-block-size` on the element to change that. Without a `block-size` it takes its rows' height, up to that `max-block-size`. Rows are `row-height` tall. Set `font-size` on the element (default `0.875rem`) to scale the text.
- **Fonts:** the header and the cells use your page's font.
- **Colours:** the table is `--sb-surface-card` with a `--sb-border` frame, rows are separated by `--sb-border-subtle` lines, and placeholders are sb-virtual-scroll's `--sb-surface-hover` bars. The header is `--sb-surface-raised` with `--sb-text-2` labels; cells are `--sb-text-1`. A row turns `--sb-surface-hover` on hover; a selected row is `--sb-brand-subtle` with a `--sb-brand` edge. The focus ring and the sort arrow are `--sb-brand-light`. Corners are `--sb-radius`, or pixel notches while `--sb-notch` is 1, which also makes the sort arrow a stepped pixel one (a plain triangle at 0).
- **Shadow:** `--sb-shadow-overlay` sets the drop shadow of the column picker and the text overlay: one shadow without spread, such as `0 8px 16px rgb(0 0 0 / 0.3)`, or `none`.
- **Toolbar:** it shows above the table with `column-picker`, or while a control you put in its slot shows (one with `hidden`, or hidden by `data-show`, doesn't count). The Columns button and its menu are `--sb-surface-raised` with a `--sb-border` frame and `--sb-text-2` text; checkboxes take `--sb-brand`. A `<button>` you put in the slot looks like the Columns button until your page styles it.
- **Resize grips:** a `--sb-border` line, dashed while `--sb-notch` is 1, and a wider `--sb-brand-light` one while pointed at, dragged or focused (`CanvasText` and `Highlight` in forced colours).
- **Peeks:** on `--sb-surface-hover`, with an edge shadow from `--sb-text-1` (an outline in forced colours). The overlay with a focused cell's whole text looks like the column picker: `--sb-surface-raised` with a `--sb-border` frame and the `--sb-shadow-overlay` shadow.
- **Rich cells:** links are `--sb-brand-light` and underlined, suffixes `--sb-text-muted`. Badges take their tone from `--sb-info`, `--sb-ok`, `--sb-warn` and `--sb-danger` (`neutral` from `--sb-text-muted`), with a tinted background and border. A linked badge keeps its badge colour and gets the link's underline.
- **Hue badges:** the text is `oklch(L C hue)` with `--sb-hue-l` and `--sb-hue-c`, on an opaque `oklch(L C hue)` with `--sb-hue-bg-l` and `--sb-hue-bg-c`; the border is the text colour, faded. Unset, they follow the colour scheme: text `0.45 0.15` on `0.95 0.04` in a light one, `0.86 0.12` on `0.32 0.07` in a dark one, which keeps the text at 4.5:1 or more on its badge at every hue (at least 5.4:1 on Daylight and 7.5:1 on Deep Space, tested every 15 degrees). The tokens are plain numbers and apply in both schemes, so a page sets them per theme, next to its other theme tokens, and then owns their contrast:

  ```css
  [data-sb-theme="daylight"] { --sb-hue-l: 0.42; --sb-hue-c: 0.16; --sb-hue-bg-l: 0.94; --sb-hue-bg-c: 0.05; }
  ```
- **Parts:** `grid` (the sb-virtual-scroll that scrolls), `header` (the header row; its font sizes the `ch` and `em` of column widths, so set fonts on `column`), `column` (a header cell), `row` and `cell`. Selected rows are also `selected`, so `::part(row selected)` styles only those. In rows with cell objects, a cell holds a `text` (also `link` for a link, `badge` for a badge of a tone or a hue, so `::part(text badge)` styles only badges), inside it an `icon`, and a `suffix`; in a table with lists, each of a cell's values is an `item` holding those. Above the table: `toolbar`, `columns-button`, `columns-menu` (the popover), `column-option` (a label with its checkbox) and `reset-widths` (the menu's reset item). `peek` is the overlay with a focused cell's whole text. In a header, `column-grip` is the resize grip. Your page's `::part()` rules win over the component's own, without `!important`.

```html preview
<style>
  .my-table { --sb-brand: var(--sb-accent); }
  .my-table::part(column) { text-transform: uppercase; font-size: 0.75rem; }
  .my-table::part(row selected) { font-weight: 700; }
</style>
<sb-data-table class="my-table" label="Planets" selection="single" selected='["earth"]' row-height="40"
  columns='[{"key":"name","label":"Planet"},{"key":"moons","label":"Moons","align":"end"}]'
  rows='[{"id":"venus","name":"Venus","moons":0},{"id":"earth","name":"Earth","moons":1},{"id":"mars","name":"Mars","moons":2}]'></sb-data-table>
```

## Accessibility

It follows the WAI-ARIA grid pattern:

- **Structure:** a `grid` with `aria-rowcount` for every row there is (plus the header), and `aria-rowindex` on each rendered row, so a screen reader knows where it is in the whole table, not in the few rows the page holds. Sorted headers have `aria-sort`; with a `selection`, rows have `aria-selected`. The grid is `aria-busy` while `loading` is set.
- **Focus:** one cell at a time is in the tab order: the first header, then the cell focused last, or the header again once that cell's row is gone. Sortable headers are buttons.
- **Keys:** the arrows move between cells, Home and End to the first and last cell of the row, Ctrl+Home to the first header, Ctrl+End to the last cell of the last row, Page Up and Page Down by a view. Moving past the rendered rows scrolls there, and the focus lands when the rows arrive. Space selects or unselects the row, Enter emits `sb-row-activate` (so does a double click, which selects only once). On a sortable header, Enter or Space sorts.
- **Links in cells:** a link is not a tab stop of its own; the cell is, and Enter on it follows the link (after `sb-cell-activate`). Space still selects the row. A cell with several links has an `aria-description` (`links-hint`). F2 on a cell with links, or Enter on one with several, moves the focus to its first link. There Tab and Shift+Tab move between the cell's links without wrapping: Tab after the last leaves the table, Shift+Tab before the first returns to the cell, and so do Escape and F2. Enter follows the focused link, the arrows go back to moving between cells, and new rows from the server keep the focus on the same link. Escape on a cell is left alone, so it still closes a modal or drawer around the table. Linked items in a list are at least 24 px wide.
- **Resizing:** the grips are no tab stops. Alt+ArrowRight or Alt+ArrowLeft on a header moves to its separator (named by the column, with `aria-valuenow`, `-valuemin`, `-valuemax` and `-valuetext` in px), where the arrows change the width by 8 px (32 with Shift; mirrored right to left), Home goes to the minimum and End fits. Enter, Tab and Escape go back to the header; Escape also restores the width. Headers are named by their titles, so a separator's value never joins a header's name.
- **Column menu:** the Columns button has `aria-haspopup="dialog"` and `aria-expanded`, and opens a dialog named by `columns-label` with a native checkbox per column. The focus goes to the first checkbox; Tab and Shift+Tab cycle through them, Space toggles one (the focus stays on it), and Escape closes only the menu, also inside a drawer, and returns the focus to the button.
- **Long text:** the overlay with a focused cell's whole text is `aria-hidden`, since the cell already gives its full text to screen readers. Escape closes only the overlay, also inside an sb-modal, whose dialog the next Escape closes.
- **Badges:** a tone or a hue is colour only, so the badge's text has to carry the meaning ("Failed", not a red dot; a person's name, not a coloured pill without text). Two people may also share a hue. In forced colours, links use the system's link colour and badges lose their fill and keep a border.
- **Icons:** hidden from screen readers unless the cell has a `symbolLabel`, which is read before the text. In forced colours they take the text's colour.
