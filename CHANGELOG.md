# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

#### Components

- **`sb-upload`:** drop, paste or pick files, folders or a photo from the camera. They upload in chunks over [tus 1.0](https://tus.io): a lost connection repeats at most one chunk, an upload can be paused, and picking the same file after a reload goes on where it stopped. `view` shows a list, a grid of previews or a single file. `shrink` scales JPEG, PNG and WebP images down in the browser and removes their metadata, the location among it. `effect` adds a showpiece, loaded on first use: `cargo`, `reveal` or `particles`. The stored files are the server's (`value`): removing and reordering are commands. The demos upload to `/demo/upload`, which counts the bytes and keeps nothing.

### Changed

#### Components

- **Rocket lists compile their rows' Datastar expressions once instead of once per row.** A `data-for` wrote each row's own signal path into its rows' expressions, so every row had texts of its own and Datastar compiled each again. With `patches/rocket/0014` a row reads its path from keys on its elements, and Datastar compiles each text once: in headless Chromium an `sb-tree` with 300 items renders in about 140 ms instead of 220 (27 compiles instead of 8,103), and an opened `sb-select` with 500 options in about 90 ms instead of 290 (34 instead of 3,532). Pages and pinned install snippets load the new build (`/c/datastar@b473ce7d15ad/`); on the official release the components work as before, only slower on long lists.

#### Site and server

- **lith v0.6.0**, built with Go 1.27.5, with SQLite v1.64.0, compress v1.21.0 and templ v0.3.1118. The Showcase's board is compressed once for all its viewers from eight on, and database reads cost less.

## [0.13.0] - 2026-12-15

Confluence-style tables in sb-data-table: several values in one cell, colours by hue, icons from a sprite, and the whole text of a long cell on keyboard focus. Tables draw two to three times faster, a cell no longer keeps another row's link after a sort, and Go 1.27.5 fixes four standard-library vulnerabilities.

### Added

#### Components

- **`sb-data-table`, several values in one cell:** a row's value may be a list, an array of scalars and cell objects (`"weeks": [{"value": "KW 51", "tone": "info"}, {"value": "KW 53", "tone": "info"}]`), or a cell object with `items` and its own `value` as the sort key. Each item has its own link, badge and icon, on the row's one line. A list sorts by its `value`, else by its first item; an empty one sorts last. A screen reader and a copy get the items with `list-separator` between them (", " by default). On a cell with several links, F2 or Enter moves the focus to its first link, Tab and Shift+Tab go between them, and Escape or F2 return to the cell; `links-hint` tells a screen reader so. `sb-cell-activate` reports the clicked item's `value` and its `index`. In the templ wrappers: `sb.Cells{…}`, or `sb.Cell{Value: …, Items: …}`.
- **`sb-data-table`, colours and icons:** `hue` (degrees) shows a cell as a badge in that hue, so a person or a space can have the same colour in a table as elsewhere on the page. Its lightness and chroma come from `--sb-hue-l`, `--sb-hue-c`, `--sb-hue-bg-l` and `--sb-hue-bg-c`, with defaults that reach at least 4.5:1 for every hue on light and dark themes. `symbol` draws an icon before the text, a `<symbol>` from an `<svg slot="icons">` inside the table, and `symbolLabel` names it for screen readers. `tone` still wins over `hue`. In Go: `Hue *int`, `Symbol` and `SymbolLabel` on `sb.Cell`.
- **`sb-data-table`, long text:** a cell focused by keyboard whose text doesn't fit the table shows it whole, wrapped, in an overlay below or above the cell (the part `peek`); Escape closes it. Hover keeps the one-line peek. `title` on a cell sets a native tooltip.

### Changed

#### Components

- **`sb-data-table`:** cells are drawn directly instead of through a template per cell, so a table renders two to three times faster: 85 rows of 8 cell objects paint in about 100 ms in headless Chrome, from about 250 ms. The module `cells.ts` (`cells.js`) holds the cell model. A focused cell whose text opens the overlay no longer widens on one line as well.
- **`sb-virtual-scroll`:** measuring the header no longer restyles every item: the scroll padding is set on the scroller itself, not through an inherited custom property.

#### Site and server

- **Go 1.27.5**, for four fixes in the standard library: excessive CPU use in `net/http`'s IDNA processing (GO-2026-7051) and in `httputil.ReverseProxy` with many trailers (GO-2026-7052), HTTP/2 connections through an HTTPS proxy pooled under the target's authority (GO-2026-7049), and memory held by unused errors in `encoding/json` decoding (GO-2026-7038).

### Fixed

#### Components

- **`sb-data-table`:** after a sort or new rows, a cell without a suffix, link or tone no longer shows the one the row held before, which could be another row's live link.

## [0.12.1] - 2026-12-10

One fix: ArrowDown on sb-tree's last row no longer adds an empty row labelled "undefined".

### Fixed

#### Components

- **`sb-tree`:** ArrowDown on the last row no longer adds an empty row labelled "undefined" (on component pages, gallery cards and wherever a tree took the focus). The key handler read one row past the end of a signal array, which creates that entry.

## [0.12.0] - 2026-12-01

Dates with month names, and statuses told by shape as well as colour: sb-date-picker's `format="medium"` shows and reads "27 Nov 2026", and sb-toast and sb-alert show a dot, check, exclamation mark or cross. A searchable select keeps its value in sight when it opens.

### Added

#### Components

- **`sb-date-picker`:** `format="medium"` shows the date with the month's short name in the element's language, `27 Nov 2026` in British English, `27. Nov. 2026` in German and `Nov 27, 2026` in US English, also in ranges (`27 Nov 2026 – 3 Dec 2026`), with `time` (`27 Nov 2026, 14:30`) and in the time row. The field reads short and long month names in any case, with or without the language's dots, and the numeric form as before: `<sb-date-picker format="medium" lang="en-GB" value="2026-11-27">` takes `27 november 2026` and `27/11/2026`. The value stays ISO, and the placeholder the numeric pattern. The default, `numeric`, is unchanged. In the templ wrappers it is `Format sb.DatePickerFormat`.
- **`sb-toast` and `sb-alert`:** the status light is the part `light`, and also `light-<variant>` (`light-ok`, `light-danger`…), so a page can restyle one status alone with `::part(light-danger)`. sb-alert's `icon` slot still replaces it.

### Changed

#### Site and server

- **Bundle budget:** the component bundle's budget is 112 KiB (brotli), up from 104 KiB: with the date picker's month names and the status shapes, the bundle reached 104.3 KiB, and pages would have loaded the autoloader instead. `TestBundleFitsBudget` now fails when the bundle outgrows its budget.
- **lith v0.5.10.** No changes for Starbase; lith now embeds the same Datastar build as Starbase (`datastar@5f98646d7d3d`).

### Fixed

#### Components

- **`sb-select`:** a searchable or remote single select with a value no longer empties its field to the placeholder when the list opens, which made the value look gone. The field keeps the chosen label, selected, so typing replaces it; the list shows every option until the user types.
- **`sb-date-picker`:** setting the `month` property while the focus is in the calendar keeps the focus on a day, as the attribute did. It got lost when the focused day sat in a row the new month doesn't have (30 November 2026 to October).
- **`sb-toast` and `sb-alert`:** the status is no longer told by colour alone (WCAG 1.4.1). The status light has a shape per variant: a dot for info, a check for ok and success, an exclamation mark for warn and warning, a cross for danger. They are pixel shapes at `--sb-notch: 1` and smooth at `0`, and stay visible in forced colours. The light grows from 12 to 14 px so the shapes read.

## [0.11.2] - 2026-11-19

Rocket components around morphed content re-scope once per frame instead of once per patched element, so a frame patching hundreds of elements inside components no longer blocks the page for most of a second.

### Fixed

#### Components

- **Rocket components around morphed content re-scope once per frame instead of once per patched element.** Datastar's element patch sent `datastar-scope-children` to the nearest component around every element it morphed, and the component rewrote and applied the Datastar attributes of all its children each time. A frame patching 370 elements by id inside five `sb-details` took a 716 ms long task in headless Chromium (2.8 s at CPU 4x); with `patches/rocket/0013` it re-scopes each component once, with no task over 50 ms (89 ms at 4x). Pages and pinned install snippets load the new build (`/c/datastar@5f98646d7d3d/`); on the official release the components work as before, only slower on such frames. Filed upstream as [starfederation/datastar#1248](https://github.com/starfederation/datastar/issues/1248).

## [0.11.1] - 2026-11-19

Fixes from the first apps on v0.11: a 24 px remove target on sb-select's chips, readable segmented hovers in any theme, and no clipped shadows at `--sb-notch: 0`. A multiple select can close after each pick, and the docs say when `rev` is enough.

### Added

#### Components

- **`sb-select`:** `close-on-pick` closes the list of a multiple select after each pick, by a click or Enter, so it no longer stays open over the controls around it (it can flip above the field). Without it the list stays open for the next pick, as before; a single select always closes. In the templ wrappers it is `CloseOnPick bool`.
- **`sb-select`:** a chip's remove button is `::part(chip-remove)`.
- **`sb-radio-group`:** `--sb-segment-hover` sets a segmented pill's fill under the pointer.
- **`sb-radio-group`:** its README has a Text and language section (`label` is its only text), and says that `<sb-radio>` children are markup the group reads, never defined, so a check for undefined elements leaves them out (`:not(:defined):not(sb-radio)`).

#### Site and server

- **Docs: when `rev` is enough.** contribute.md, CLAUDE.md and every README with `rev` say that it only helps where the server renders the outcome into the element's own frame. A view rendered once for every tab (a refusal reaches only the refusing tab) and an outcome no command records (a rate limit, a failed request, being offline) need `revert()`.

### Fixed

#### Components

- **`sb-select`:** a chip's remove button answers clicks over 24 × 24 px, WCAG 2.2's minimum target, instead of about 18 px; the glyph and the chip keep their size.
- **`sb-radio-group`:** a hovered segmented pill no longer takes `--sb-control-border-hover`, which made its text unreadable in a theme that maps that token to its ink colour. The fill moves 12% toward the text colour instead, which looks as before in Starbase's themes.
- **Pixel corners at `--sb-notch: 0`:** sb-alert, sb-busy, sb-checkbox, sb-checkbox-group, sb-data-table, sb-date-picker, sb-details, sb-dropdown, sb-image-compare, sb-popover, sb-radio-group, sb-range, sb-slider, sb-toast and sb-toggle no longer clip their frames at `--sb-notch: 0` (and so under `data-sb-style="smooth"`), so a page's `box-shadow` or outline on a part shows (sb-radio-group's chosen pill, sb-dropdown's trigger and menu). A container style query on `--sb-notch` does it, in CSS alone (Chrome 111, Safari 18, Firefox 151). Arrows and other glyphs keep their shapes. The track of sb-slider, sb-range and sb-busy loses an edge shadow the clip-path always hid.

## [0.11.0] - 2026-11-19

A refused command reverts its control without a script on the page (`rev` on every value component), a page can mark any control as pending, and `sb-radio-group` gets a segmented look.

### Added

#### Components

- **`rev` on every value component:** sb-select, sb-slider, sb-toggle, sb-code-editor, sb-tabs, sb-rating, sb-tree, sb-checkbox, sb-checkbox-group, sb-date-picker, sb-range, sb-radio-group, sb-dropdown's radio group and sb-data-table's `selected` take `rev`, as sb-input did: a number the server bumps with every command it answers for the field, applied or refused. A new `rev` makes the server's value win even when it is unchanged, so a refused edit reverts and leaves `:state(pending)` with no script on the page; the same `rev` again changes nothing. In the templ wrappers it is `Rev *int`. A change of `rev` no longer re-renders sb-input.
- **`pending` on buttons and value components:** sb-button and every value component (sb-input and the ones above) take `pending`, a boolean by presence: the page's word that a command is on its way, e.g. `data-attr:pending="$_saving"` with a signal the server's answer clears. While present, the host has `:state(pending)` and `aria-busy` (through ElementInternals), styled like `confirm`'s pending, and the two add up: removing `pending` leaves an unconfirmed edit pending, and `revert()` leaves the page's `pending`. It re-renders nothing, so a focused control keeps its focus, and on sb-button it blocks nothing, unlike `loading`. In the templ wrappers it is `Pending bool`.
- **`sb-radio-group`:** `variant="segmented"` lays the choices out as a row of pills sized like sb-button (`size`: `sm`, `md`, `lg`), the chosen one filled with `--sb-brand`, that wrap onto the next line when the row runs out of room. It is the same radio group: roving focus, arrow keys, Home and End, disabled choices, form data and the command contract. Pixel corners follow `--sb-notch` (round ends at 0), and in forced colours every pill has a border and the chosen one is filled with `Highlight`. New part: `checked` on the chosen item, in both variants (`::part(item checked)`).
- **`sb-toggle`:** its README has a Text and language section: `label` or `aria-label` names the switch, and the English fallback "Toggle" shows only without either.

#### Site and server

- **templ wrappers:** `sb.Release` is the release without its "v" (`"0.11.0"` for the tag `v0.11.0`), and the README says a checkout of a release commit carries both `vX.Y.Z` and `templ/vX.Y.Z`, so the release is read with `git describe --tags --match 'v[0-9]*'`, as deploys and builds now do.

## [0.10.0] - 2026-11-17

Every component gets a typed templ wrapper in the new module `github.com/zweiundeins/starbase/templ`, generated from its manifest, with script imports pinned to the release: a list, the autoloader, or exactly the components a page rendered. `sb-toast` takes a link or an action per toast and stops counting down while the page is hidden.

### Added

#### Components

- **`sb-toast`:** a toast can carry a link or an action: `href` or `action` with a `label` in the page's words (without a label, neither is shown). The link is an `<a href>` that closes the toast on a plain click and keeps it on a click that opens it elsewhere; the action is a `<button>` that emits `sb-toast-action` with `{id, action}` and closes the toast. Both sit in the tab order before the close button, are described by the toast's message and announced with it, and keyboard focus moves on to the next toast when they close theirs. Countdowns stop while the page is hidden (a background tab) and resume when it is shown, so a toast never expires unseen. The templ wrappers' `sb.ToastMessage` has `Href`, `Action` and `Label`.

#### Site and server

- **templ wrappers:** the module `github.com/zweiundeins/starbase/templ` (package `sb`, in `templ/`, depending on templ and the standard library only) has a typed templ component for every component, generated from its manifest by `go tool task templ-wrappers`: `@sb.Toggle(sb.ToggleProps{Label: "Notifications", Checked: true})`.
  - **Types:**
    - Props are fields with doc comments from the manifest. Booleans work by presence, and flags that are on by default are `sb.Flag`.
    - `oneOf` values are constants named after their type (`sb.ToggleSizeLg`, `sb.ToastVariantOK`).
    - Whole numbers are `int`, others `float64`. Numbers whose default isn't 0, values that are the server's word, and server data such as `sb-virtual-scroll`'s `offset` are pointers (`sb.Int(0)`, `sb.Num(0)`, `sb.Str("")`).
    - Lists in a string attribute are `[]string`. JSON props are Go types (`sb.DropdownItem`, `sb.Option`, `sb.Column`, `sb.RangeValue`, …), where `nil` keeps the component's default and an empty slice writes `[]`.
  - **Content and attributes:** content goes in as templ children, and events and Datastar attributes in `Attrs` (`sb.Merge` joins several sets). `sb.TabSlot` and `sb.TabSlug` name `sb-tabs`' panel slots.
  - **Loading:**
    - `sb.Imports` loads Datastar and the components, pinned with their integrity hashes, from a list or through the autoloader.
    - `@sb.Tracked(sb.ImportsProps{}) { … }` around `<body>` loads exactly the components rendered inside it, with the CSP nonce.
    - `ScriptsOnly` leaves out the import map and Datastar.
    - `sb.Collect`, `sb.Pin`, `sb.DatastarBuild`, `sb.Snapshot`, `sb.Version` and `sb.Release` serve a page that loads the files itself.
  - **Docs:** every component page has a templ tab under Installation.
  - **Checks:** CI fails when the wrappers are stale, and tests the module on its own. Browser tests render every component through its wrapper, with every field set, on Starbase's Datastar build and on the official release, and load a tracked page under a nonce CSP.
  - **Versioning:** the module is tagged `templ/vX.Y.Z` with each release.

## [0.9.0] - 2026-11-16

Starbase runs on Datastar v1.0.5 and lith v0.5.8. Booleans follow HTML: present means true, and Starbase's own Datastar patch for `"false"` is gone. `sb-tree` renders from server markup with real links, `sb-dropdown` takes rich items, group headings and links, and `sb-virtual-scroll` gets feed keys, aligned windows and unknown totals. Every visible text is a prop, numbers and dates follow the page's language, and the bundles name their licences. Commands are ops that the tab's state acknowledges, Prometheus metrics come from lith, the Unix socket is closed to other local users, and Go 1.27.4 fixes two standard-library vulnerabilities.

### Removed

#### Components

- **Booleans:** the `="false"` spelling of `checked` (`sb-toggle`, `sb-checkbox`), `open` (`sb-details`, `sb-popover`, `sb-dropdown`, `sb-date-picker`, `sb-modal`, `sb-drawer`), `busy` (`sb-busy`) and `expanded` (`sb-image-compare`). Any value is present, so `open="false"` now means open, as in HTML and on the official Datastar. Leave the attribute out instead.

#### Site and server

- `patches/rocket/0001`, which read a boolean's `"false"` and `"0"` as false: Starbase's Datastar build is v1.0.5 with 0002 alone, and has a new hash (`/c/datastar@<hash>/`). Snapshots pinned before keep their build.
- Windows builds: releases and CI build for Linux and macOS.

### Changed

#### Components

- **Numbers in the element's language:** `sb-rating`, `sb-range`, `sb-slider`, `sb-gauge`, `sb-meter`, `sb-sparkline`, `sb-busy` (the bar's value) and `sb-image-compare` (the divider's position) format their numbers with `Intl.NumberFormat` in the nearest `lang`, else the page's, else the browser's: `2,5` under `lang="de"`. English pages read as before. `sb-data-table` formats its cells and sorts its rows in that language too, instead of the browser's.
- **Booleans, the server's word:** `checked` (`sb-toggle`, `sb-checkbox`), `open` (`sb-details`, `sb-popover`, `sb-dropdown`, `sb-date-picker`, `sb-modal`, `sb-drawer`), `busy` (`sb-busy`) and `expanded` (`sb-image-compare`) are the attribute's presence, as in HTML: adding it says true and removing it says false, and either wins over a local edit, while identical markup still keeps one. A removed attribute used to be ignored; now a frame without `open` closes an open `sb-modal` or `sb-drawer`, and the focus goes back to where it was. Render the state as it is (templ `checked?={ on }`, `data-attr:open` with a boolean). A `checked` bound with `data-bind` to a signal that can be true when the page loads, in a region the server morphs, needs `data-preserve-attr="checked"`.
- **Booleans on by default:** these flags are enumerated `true`/`false` attributes (`oneOf(true, false)`), turned off with `x="false"` as before: `sb-alert` `open`, `sb-code-editor` `line-numbers`, `sb-code-playground` `auto-run`, `sb-count-up` and `sb-odometer` `grouping`, `sb-drawer` `modal` and `closable`, `sb-meter`, `sb-range` and `sb-slider` `show-value`, `sb-modal` `closable`, `sb-nebula` `stars` and `parallax`, `sb-relative-time` `sync`. Markup stays as it is, and every component is now defined on the official Datastar v1.0.5, which refuses a boolean prop's default (a browser test loads them all on it). Their manifests list them as `oneOf` with the values `[true, false]`, which the Playground shows as a switch. A submitted component with `bool.default(…)` is refused.
- **`sb-pixel-board`** keeps a painted pixel pending until `cells` answers it, with its colour or another painter's, instead of dropping it after 3 seconds. `revert()` drops the pixels in flight: the Showcase calls it when a paint fails (the rate limit's 429, or no answer), so a refused stroke goes at once.
- **`sb-tree`:** a row's accessible name is its label alone, and its `data-meta` text is the row's description (`aria-describedby`), so a row reads as "Guide" with "3" after it instead of the name "Guide 3"; the "Loading" text is no longer part of the name either. The README has a rule for the page's stylesheet that keeps closed branches hidden until the component upgrades (those without `data-open`, except the ones above the `aria-current` item), and Starbase's pages use it.
- **Docs:** pages and examples that revert a control on a failed command also do it on `retries-failed`, which Datastar sends instead of `error` when it gives up on a request that got no answer: the command examples in contribute.md and the components' READMEs, and the kanban demo's landing markers.

#### Site and server

- **One-file bundles name their licences:** the banner of `<slug>.bundle.min.js` (and so `cmd/dist`'s files) adds "MIT, (c) zwei und eins gmbh", or a component's own licence and author ("Beerware, (c) derekr"), and the code vendored into it. The site's `/c/bundle.js` names Starbase's licence and every component's own or vendored one, and `sb-qr-code`'s vendor folder carries uqr's licence. `minFormat` is `min4`, so every component gets a new version; pinned URLs keep their bytes.
- **`vendored:` front matter:** a component with a `vendor/` folder names the code in it with its version and licence (`sb-qr-code`: uqr 0.1.3, MIT; `sb-echarts`: ECharts 6.1.0, Apache-2.0; `sb-code-editor`: Prism 1.30.0, MIT).
- **Commands are ops**, lith's pattern: `sbCommand` (`static/js/commands.js`) gives each an op id in the `Op-Id` header under a key, the command records the newest op of its key in the tab's row, applied or refused (`TabState.Ops`), and every frame renders the acks in `#ops`. A control still pending when its op is acked goes back with `revert()`, so a refusal or a value normalized back to the stored one shows as such; so does one whose request failed (an error status, or `retries-failed`), or whose stream connected again without the ack, with `sb-op-failed` for the page's words. Commands answer 204 once committed (`writer.Do`), so the next frame acks them.
- **Refusals in the tab's state:** a check a person can fail is a refusal the command records, answered 204, instead of a 400: the Showcase's thrust above 90% and a malformed call sign (`SetFlight.Apply`, `FlightPlan.Refusal`), and a playground snippet over 64 KB or a full snippet store (`SaveSnippet.Apply`, `TabState.ShareRefusal`, which also replaces the 507). The page renders the reason, and the control goes back on the op's ack. A 400 is left for what no control sends. The playground's Save & share button ends its pending state when the save fails, and says so.
- **Tab state:** a command that stores a tab's state (the gallery's search, category and sort, the Showcase's flight plan, a playground share) answers 409 while the tab has no open render stream, so a made-up tab id creates no row. The page keeps such a command pending and sends it again once its stream connects (right after loading, or during a deploy's reconnect), the newest per key and at most once per connect. A render stream's id is its session and its tab. Tab state untouched for a day is swept every hour, instead of after 30 days at startup. A page left open keeps its state: every hour, one command marks the rows of the tabs with an open stream as touched, without rendering anything.
- **lith v0.5.8.** Test databases run without fsync (`Synchronous: "OFF"`, only under `testing.Testing()`).
- **lith instead of Starbase's own code:**
  - The render streams' cap per client is lith's (`Spec.Client`, `Options.MaxStreamsPerClient`, still 24).
  - `/healthz` is lith's `edge.Health` (the same `ok <version>`, now `no-store`), and a panic is caught by `edge.Recover`, which logs its stack and aborts a response that has begun instead of appending an error to it.
  - The rate limits (painting, snippet saves, the playground's size line, type check and transpiler, the star catalog's downloads) are lith's `edge.Limiter`, with the same rates and bursts, and check the client's address before the session, so a client that drops its cookie no longer makes a bucket per request.
  - The playground's transpiler keeps its answers in a `live.Cache` of 4 MiB, which keeps the ones asked for again, instead of a map of 256 that it emptied when full.
- **Request bodies:** the server has a `ReadTimeout` of 15 s, so a client that trickles a body no longer holds a connection; the playground's large bodies (512 KiB) and the dev route's (4 MiB) are read through lith's `edge.UploadBody`, which gives a slow but steady upload the time it needs. A body over its cap on those routes gets 413 instead of 400.
- **Bare statuses:** refusals no person reads (rate limits, a busy writer, a full snippet store, the telemetry stream while the server stops, the downloads' cap) answer with their status and no body, as lith's streams do.
- **Star downloads:** a download of selected stars runs its `IN` list with `sqlite.Uncached`, so the lists' many texts take no place in the statement cache.
- **Bundle budget:** the component bundle's budget is 104 KiB (brotli), up from 100 KiB: the bundle had reached 102.5 kB, and pages would have gone back to the autoloader.
- **Data table docs:** they list the server code behind the fit widths again, so the page needs a 512 KiB compression window per tab: 120 MiB of stream memory now holds about 105 of its tabs with zstd and 65 in browsers without zstd (the largest page; smaller pages hold more).
- **Dependencies:** templ v0.3.1100 (it sanitizes URL attributes by html/template's rules, `data-*` ones included; a test renders every page and fails on a sanitized value), modernc.org/sqlite v1.62.0 (SQLite 3.54.1), brotli v1.3.0, klauspost/compress v1.20.4, minify v2.24.25, goldmark v1.8.7, x/oauth2 v0.38.0, x/sys v0.50.0, x/text v0.44.0.

### Added

#### Components

- **Text props:** every text a component shows or reads out is a prop with an English default (the same as before), with `{placeholders}` where a value goes in, so a page in any language can set them. New: `sb-toast` `dismiss-label` ("Dismiss: {message}"); `sb-modal` and `sb-drawer` `close-label`; `sb-alert` `dismiss-label`; `sb-input` `submit-label`; `sb-select` `remove-label` ("Remove {label}"), `empty-label`, `searching-label` and `hint-label`; `sb-date-picker` `choose-label`, `previous-year-label`, `previous-month-label`, `next-month-label` and `next-year-label`; `sb-sparkline` `summary-label` ("Trend of {count} points: latest {latest}, low {low}, high {high}") and `empty-label`; `sb-rating` `value-label` ("{value} of {max}"); `sb-range` `start-label` and `end-label` ("{label} start"); `sb-image-compare` `value-label`; `sb-dropdown` `empty-label`; `sb-tree` `loading-label`; `sb-code-editor` `problem-label` ("Line {line}: {message}"); `sb-pixel-board` `label`, `cell-label`, `palette-label` and `swatch-label`; `sb-voxel` `label` and `spinning-label`; `sb-code-playground` the texts of its bar, preview and console. Without a label, `sb-select`, `sb-range`, `sb-rating`, `sb-gauge` and `sb-code-editor` take the host's `aria-label` before their English fallback name. Each README has a "Text and language" section, and a browser test renders every component under `lang="de"` with its text props set and fails on English that still shows.
- **`sb-context-menu`:** a trigger, or the element with its context id, checks items with `data-menu-checked="<action> …"` (`aria-checked`, as `menuitemradio` or `menuitemcheckbox` after the item's `data-menu-check`) and leaves items out with `data-menu-hidden="<action> …"`, along with the separators that strands, so one menu shows each trigger its own state. Patch 0150, an upstream candidate.
- **`sb-data-table`:** columns the user resizes. With `resizable`, each header has a grip at its end to drag (the pointer is captured, the tracks follow once a frame) or double-click to fit, and Alt+ArrowRight or Alt+ArrowLeft on a header moves to its separator, where the arrows change the width by 8 px (32 with Shift), Home and End go to the minimum and the fit, and Escape puts the width back. `widths` (`{key: px}`) is view state like `hidden-columns`: a new map from the server wins, the same one keeps the user's, and `sb-column-widths {name, widths}` reports the whole map once per change, never during a drag. Per column, `resizable: false`, `min` and `fit` (the server's width for the whole result; without it the table measures the rows at hand). The column picker gets "Reset column widths". The docs' star catalog (`/demo/data/rows`) sends a `fit` per column from SQLite.
- **`sb-data-table`:** a cell whose text is clipped shows all of it while it is pointed at or focused, over its neighbours, and a cell in the last column grows toward the start. The row keeps its height and the list its scroll size, so the virtual scroll's window stays put.
- **`sb-dropdown`:** link items. An item with an `href` (in `items`, or `<a slot="item" href>` as markup) renders as `<a role="menuitem" href>` the browser follows, also into a new tab with Ctrl, Cmd or a middle click. It emits no `sb-select`, the menu closes, and the keys, the type-ahead, submenus and `disabled` treat it like any item. A radio group's items never become links.
- **`sb-dropdown`:** rich markup items. An element marked `data-icon` inside a slotted item (an inline SVG, an `<img>`) is copied into the row's icon place, and its other elements (a lozenge with a status name) are copied into the row in place of the text, which stays the row's accessible name, type-ahead text and label. The copies keep their attributes, so a page colours a lozenge per item through `::part()` and an inline custom property (`style="--tone: …"`) or a second part name. A radio menu's trigger shows the chosen rich item the same way, following the pick, the server's `value` and new item markup; its accessible name stays "Status: In progress". JSON `items` stay text. New parts: `icon` and `label` (a row's text). The README says how to colour items per value without inline styles (a part name per value), that opening moves the focus to the first row a frame after `sb-open`, and that with `confirm` the default trigger shows the pending pick.
- **`sb-dropdown`:** group headings. `<div slot="item" data-group>Move to</div>`, or `{"group": "Move to"}` in `items`, heads the items after it, up to the next heading, a divider or the end of that menu level. The heading is a label row that the keys, the type-ahead and clicks pass over, and assistive tech gets a `group` that holds its rows, named by the heading's text whatever its `text-transform`. A radio menu keeps one value across its groups, and submenus take headings too. Headings are text. New part: `group-label`.
- **`sb-tree`:** reads its tree from nested lists inside the element, like `sb-toc`, so it works before JavaScript and crawlers see it. An item with an `<a href>` is a link row: a click, Enter, a middle click and Ctrl or Cmd with a click are the browser's. `aria-current` marks the page (its branches open), `data-icon` copies an icon (an inline SVG) into the row, `data-meta` shows a short text after the label, `data-open` opens a branch, and `data-lazy` asks for the children with `sb-load`, which the server answers by patching a `<ul>` into the `<li>`. A morph of the list keeps the user's open branches and focus; a changed `data-open` wins. The component keeps the children a lazy item received while a morph sends its `<li>` again with `data-lazy` and no list, so one server-rendered tree can serve every tab: a list from the server replaces them, and an item the server leaves out forgets them. The JSON `items` and `loaded` still work, and a list wins over them. The README says how to colour the copied `data-icon`s, which page classes don't reach. The docs' `/demo/data/children` answers `&tree=<id>` with that markup.
- **`sb-virtual-scroll`:** keeps the reader's place when items arrive before the window. Items with a key (`data-key`, else `id`) keep the one in the top row of the view where it was after a morph, unless the list is at the top and idle, where new items show at the top as before. Without keys nothing changes.
- **`sb-virtual-scroll`:** is `aria-busy` while a window is on its way, like `:state(loading)`, through its `ElementInternals`, so a morph never strips it.
- **`sb-virtual-scroll`:** the keys of the ARIA feed pattern with `role="feed"` on the host. Page Down and Page Up move the focus to the next and the previous article, also to one outside the window, which takes the focus once its window arrives; Ctrl+End and Ctrl+Home move it to the next Tab stop after the feed and the last one before it.
- **`sb-virtual-scroll`:** `step` rounds a window's offset down and its end up to a multiple of `step` items, so readers scrolled to about the same place ask for the same window and a server can render it once for all of them. The default, 1, rounds nothing. With a server cap, the buffer shrinks until the rounded window fits.
- **`sb-virtual-scroll`:** `item-size` takes a CSS length as well as px (`2.25rem`, `calc(1lh + 1rem)`, `var(--row)`), measured in whole px and again whenever it changes, such as with the page's font size; the row at the top of the view stays there.
- **`sb-virtual-scroll`:** `total="-1"` for a list whose length the server doesn't know yet: the scrollbar reaches one window past the furthest item sent and grows with each window, and `sb-window` asks past the known end until the server sends the real total with the last window. The docs' `/demo/data/list` takes `&kind=feed` (focusable articles) and `&unknown`, and the README has a feed example with all four.

#### Site and server

- **Metrics** for Prometheus on a loopback listener of their own (`METRICS_ADDR`, on the host `starbase-metrics.socket` at 127.0.0.1:8198): the writer's, the render loop's and the stream budget's numbers from lith/prom under `starbase_`, so Starbase shows on the host's "lith apps" dashboard.

### Fixed

#### Components

- **`sb-context-menu`** sets `position-area: none` with the rest of its anchored position, so a page's own `position-area` no longer moves it off its trigger. Patch 0007, an upstream candidate. Its README also says how to keep the element from showing as an empty box before its module runs.
- **`sb-data-table`'s header** lines up with its rows when column widths are in `ch` or `em`: the header row was bold, and those units resolve in each row's own font (1 to 10 px of drift over seven `ch` columns in Pixelify Sans). Header text takes its font through `::part(column)`, never `::part(header)`; the README's styling example now does.
- **`sb-date-picker` and `sb-select`** fit a column narrower than their input's natural width (about 20 characters) instead of overflowing it, and a long chip in `sb-select` shrinks to the host. Both READMEs say that a removed `value` attribute is ignored and the server clears with `value=""`.
- **`sb-range`'s docs** show "<label> start" and "<label> end" as text instead of a stray, empty label.
- **`sb-select`'s clear button** no longer covers the end of a long label: while it (or the spinner) shows, the text stops before it.
- **`sb-select`:** typing into a single searchable select that shows its value's label searches only what was typed. After Escape, a pick or a focus that left the label unselected, the typed text was appended to it ("Yuki Tanakamat"), so the search found nothing.
- **`sb-tree`** cuts a long label with an ellipsis in a narrow container instead of pushing its rows out of it; the meta stays in view. Markup and JSON alike.
- **`sb-tree`** leaves keys with Alt, Ctrl or Cmd to the browser: Alt+Left on a row went nowhere instead of back.
- **`sb-virtual-scroll`** puts the focus back on the item with the focused item's key, wherever the window now has it, as soon as the window lands, so a key pressed right after it acts on the right item. An item inserted above the focused one sent the focus to the item that then had its index; the index is the fallback once the item is gone.

#### Site and server

- **Socket permissions:** the Unix socket is `0660` in a `0750` directory, for the proxy in the service's group: at `0666`, any local user could connect and name any client in the proxy headers, past the rate limits and the stream cap. Startup logs whom the proxy headers are trusted from.
- **Go 1.27.4**, which fixes a crash in `net/http` when a `MaxBytesReader` races the response headers (GO-2026-6859) and distrusts compromised intermediate certificates in `crypto/x509` (GO-2026-6809).
- **Pinned snapshots** name the Datastar build the site runs: a new build with the same components now makes a new snapshot (`/c/@<hash>/`). It kept the snapshot that pinned the old build, so the "Pinned snapshot" install tab handed out Datastar 1.0.4 with the site on 1.0.5.
- **Demo data** (`/demo/data/rows`, `/children` and `/search`) goes out compressed: a data table's window is 8.1 KB instead of 44.9 KB. These answers bypassed lith's stream compression.

## [0.8.0] - 2026-10-14

The server runs on [lith](https://lith.zweiundeins.gmbh): memory caps the live streams, every stream is compressed, and pages reconnect after a deploy. Every component also ships as one file, `sb-select` fits a toolbar, `sb-select`, `sb-dropdown` and `sb-date-picker` can be restyled to match it, and `--sb-notch: 0` turns every pixel detail smooth. Pages render faster, file storage shrinks to a third, and Go 1.27.2 closes three `net/http` vulnerabilities.

### Added

- `sb-kanban-board` landing markers: with `data-kanban-landing`, a drop the server hasn't confirmed opens a gap at the drop slot with a marker the size of the card, until the card arrives there, the page calls `releaseLanding()` (after a refused move) or `data-kanban-landing-timeout` passes; each end emits `sb-kanban-landing-end {cardId, col, reason}`. Keyboard drops and lane moves get one too. The marker shows what the person did, never a guess at the result, and it costs no more than a drop without one.
- `sb-select` with `multiple` fits a toolbar: `summary="{count} of {total} sources"` and `max-chips` keep the closed control one line high, and `actions` adds "Select all" ("Select the N matches" while a search filters) and "Clear" rows, each one change.
- Every component as one file: `/c/<slug>@<hash>/<slug>.bundle.min.js` holds all its modules in one minified module that imports only `datastar` (`sb-kanban-board`: one request instead of twelve in three rounds), frozen and pinned like the other versioned files. The "This component" and "Self-host" install tabs offer it, and `go run ./cmd/dist -out <dir> [slug ...]` writes the same bytes from a checkout.
- `sb-select`: `:state(open)` while its list is open, and the arrow as `::part(arrow)`, so a page can draw its own, such as a stroked chevron that turns over with `:state(open)` (the README's toolbar example). By default the arrow looks as before.
- `sb-date-picker`: `:state(open)` while its calendar popover is open.
- `sb-dropdown`: `:state(open)` while its menu is open, and the caret as `::part(caret)`, so a page can recolour it with `color` or draw its own, such as a stroked chevron that turns over with `:state(open)` (the README's toolbar example). By default the caret looks as before.
- `--sb-display-case`, a style token for display text in capitals: `uppercase` by default, `none` under `data-sb-style="smooth"`. The capitals of `sb-button`'s `pixel` label, `sb-image-compare`'s tags, `sb-toc`'s label and counter and `sb-gauge`'s label follow it, so the smooth style shows them as written.
- Component pages: a "smooth style" switch in the Playground previews the component with `data-sb-style="smooth"` on its stage only (no pixel corners, hairline frames, the UI font). `sb-select`'s Playground can tick `loading`.

### Changed

- Pages render the parts that depend only on the catalog and the embedded files once, not on every frame of their render stream: the install snippets' highlighting, the Playground and API sections, the Themes page's CSS and the content pages' Markdown. A frame of a component page allocates about 22 kB instead of 1.4 MB and takes a tenth of the CPU; the Themes page about 15 kB instead of 2.2 MB. The pages are byte for byte the same.
- The autoloader loads each component as its one-file bundle, one request where it made one per module file (`sb-kanban-board`: 1 instead of 13); snapshots pinned before keep loading what they did. A component's size is its bundle and those of the components it renders, on the gallery cards, its page and the playground's size line (`sb-kanban-board`: 8.8 kB instead of 14.4 kB), with the module files under "As module files"; a library it loads on first use counts, and is marked as such (ECharts' 298.8 kB).
- The database keeps each distinct body of the published component files once (migration 010, which then vacuums the file), shared by every version that has the same bytes: on the production site 4.9 MB instead of 16.6 MB. Every pinned URL serves the same bytes with the same integrity.
- The server runs on [lith](https://lith.zweiundeins.gmbh) ([v0.2.0](https://github.com/zweiundeins/lith/releases/tag/v0.2.0)), the Go, SQLite and Datastar runtime built by zwei und eins gmbh: its writer batches the commands, and its render loop renders each changed page at most once every 50 ms, in one read transaction per render worker. Render streams are compressed with zstd where the browser takes it (Brotli otherwise) and hold less memory per open tab. Memory, not a count, caps them: the server keeps as many tabs live as 120 MiB of stream memory holds (about 134 tabs of the data table's page, the largest, 91 in browsers without zstd, and more of a smaller page), every one compressed with a window that holds its whole page, so an update costs little more than what changed, and a tab beyond that shows its page and gets its live updates once another closes, asking again every few seconds. On the Showcase, the pixel board is a view of its own: a paint renders it once for everyone watching and renders no one's page (with 150 tabs open, one person painting took about 0.1 cores instead of 7 to 11), and a viewer joining or leaving sends the others the board with the new count, not their whole page. A page reopens its stream when the connection goes silent without closing (a ping every 5 s, reopened after 15 to 20 s without one), and one address (an IPv6 /64) holds at most 24 open streams, so no one can take them all; a large group behind one shared address (carrier-grade NAT, an office, conference Wi-Fi) can meet that limit, and a page past it gets its live updates once a stream closes.

### Fixed

- The PD rockets components' minified modules also loaded three of their readable modules (`core/drag-state`, `core/keyboard`, `core/visual-outlets`), which then ran twice; `sb-kanban-board` made 14 requests instead of 12.
- The PD rockets surfaces' move animation measures every item before it animates any, so a move of many cards forces one layout instead of one per card (80 layouts, 113 ms on a 200-card board with the CPU four times slower).
- The playground's type check is the first process the kernel ends when the service runs out of memory, so a large check can no longer take the site down with it.
- `sb-gauge` and `sb-sparkline` follow `--sb-notch`: at 0 they draw smoothly at the screen's resolution (the sparkline's line straight from point to point, not stepped) instead of scaling up a pixel raster, and they redraw when it changes.
- `sb-toast`: its status light follows `--sb-notch`, a dot at 0 like `sb-alert`'s, instead of always notched.
- `sb-busy` and `sb-button`'s loading spinner follow `--sb-notch` in their motion: at 0 the bar fills, sweeps and shimmers smoothly, and the spinners' blocks are round dots, the lit one fading out to leave a trail instead of blinking.
- `sb-toggle` and `sb-meter` follow `--sb-notch` in their motion: at 0 the knob slides, the track changes colour and the blocks light up smoothly, instead of in steps.
- `sb-popover`: its arrow follows `--sb-notch`. At 0 it is a plain triangle instead of a stepped pixel one.
- `sb-details`: its marker follows `--sb-notch`. At 0 it is a plain triangle that turns smoothly, instead of a stepped one turning in three steps.
- `sb-tree`: its carets follow `--sb-notch`. At 0 they are plain triangles that turn smoothly, instead of stepped ones turning in two steps.
- `sb-data-table`: its sort arrow follows `--sb-notch`. At 0 it is a plain triangle instead of a stepped pixel one.
- `sb-dropdown`: its caret and its submenu arrows follow `--sb-notch`. At 0 they are plain triangles, and the caret turns smoothly instead of in two steps.
- `sb-date-picker`: its paging arrows follow `--sb-notch`. At 0 they are plain triangles instead of stepped pixel ones.
- `sb-select`: its arrow and its loading spinner follow `--sb-notch`. At 0 the arrow is a plain triangle and the spinner a ring turning smoothly, instead of the stepped pixel ones.
- After a deploy, Mission Control and the live examples in the gauge, meter and sparkline docs stood still until the page was reloaded. When the server restarts, it now asks each page to open its streams again, and a stream it ends for another reason stays closed.
- A page that doesn't exist asked the server for its live updates every few seconds for as long as it stayed open. The server now refuses that request with 204, which the page doesn't repeat.

### Security

- Go 1.27.2, for three fixes in `net/http` and its HTTP/2 code (GO-2026-6612, GO-2026-6613, GO-2026-6617). Starbase calls into all three.

## [0.7.0] - 2026-10-07

Ten new components, seven of them drag-and-drop and editing surfaces from derekr's PD rockets; TypeScript in the playground, with a type check on every run, and components written in TypeScript; and a licence on every component page.

### Added

- Seven surfaces from derekr's [PD rockets](https://github.com/derekr/pd-rockets), under its Beer-Ware licence: `sb-sortable-list`, `sb-drag-group`, `sb-kanban-board`, `sb-sortable-tree`, `sb-context-menu`, `sb-bento-workspace` (experimental) and `sb-inline-edit`. They work over server-rendered markup and emit what the user did (a move, a rename, a menu action) for the server to apply. `go run ./cmd/vendorpd` vendors a release with the fixes in `patches/pd-rockets` applied, each ready to offer upstream, and their docs' demos are answered by the stateless `GET /demo/arrange/{kind}`. `sb-kanban-board` also moves lanes, by a grip, Alt and the arrows, or step buttons (`sb-kanban-lane-move`, with lane ids, so a server can refuse a stale move).
- Three components that replace zweiundeins.gmbh's Lit components: `sb-image-compare`, two pictures of the same size with a divider the reader drags, taps or moves with the keys, and an optional full screen view; `sb-toc`, a table of contents that marks the section being read, with reading progress and a compact bar for narrow screens; and `sb-typewriter`, text typed behind a blinking cursor, or a cycle of phrases, without moving anything around it.
- A component can name its licence with `license:` front matter; its page and its JSON-LD show it.
- TypeScript in the playground: a switch turns `component.js` into `component.ts`, which runs with its types stripped on the server, its errors reported at the lines written. TypeScript, and JavaScript that starts with `// @ts-check`, is checked by TypeScript on the server on every run, against the types of the patched Datastar build, and its problems are underlined in the editor. TypeScript snippets can't be submitted as components yet. The compiler, TypeScript's native port, is embedded in the binary; release archives and the container image carry its licence and notices.
- Components can be written in TypeScript: `go tool task ts` type-checks `<slug>.ts` strictly, with helper modules and `.d.ts` declarations from its folder, and writes the committed `.js` that the site, the install snippets and the pinned versions serve. `sb-code-editor`, `sb-data-table`, `sb-date-picker`, `sb-dropdown`, `sb-select`, `sb-tree` and `sb-virtual-scroll` are TypeScript now (their modules are the compiler's output, so they get new versions that behave the same), and the playground opens them as TypeScript.
- A pull request's preview of a component written in TypeScript opens its `.ts` source with the TypeScript switch on, and the type check reads the modules it imports at that commit.
- `sb-code-editor`: highlights TypeScript (`language="ts"`), and `diagnostics` underlines problems sent by the page or the server, the line under the code shows the one at the caret, and F8 and Shift+F8 move between them. A problem whose word has changed disappears, so an older list doesn't point at the wrong place. `sb-code-playground` hands its own `diagnostics` to its editors, per file.

### Changed

- The patched build is Datastar v1.0.5 (Rocket beta.3) with two patches instead of twelve: the release has the other ten fixes ([#1209](https://github.com/starfederation/datastar/issues/1209), [#1217](https://github.com/starfederation/datastar/issues/1217), [#1218](https://github.com/starfederation/datastar/issues/1218), [#1220](https://github.com/starfederation/datastar/issues/1220) to [#1222](https://github.com/starfederation/datastar/issues/1222), [#1224](https://github.com/starfederation/datastar/issues/1224) to [#1227](https://github.com/starfederation/datastar/issues/1227)). The two left, whose issues upstream closed with a different answer: a boolean prop reads `"false"` and `"0"` as false and may declare a default ([#1219](https://github.com/starfederation/datastar/issues/1219)), and `observeProps` hears an attribute write whose value decodes the same ([#1223](https://github.com/starfederation/datastar/issues/1223)). The components still run on the official v1.0.4; on the official v1.0.5, the twelve with a boolean default are never defined, and `checked="false"` reads as checked.

### Fixed

- `sb-code-playground`: setting `files` while the console had output threw, and an error thrown while the code loads now shows its line.
- The playground's size line read "undefined" until the first edit when its modules came from the browser's cache.
- `sb-pixel-board`: a `palette` bound to a signal (`data-attr`) on an element added after load overflowed the stack. It, `sb-code-editor`, `sb-count-up`, `sb-gauge`, `sb-qr-code` and `sb-relative-time` no longer make such a binding depend on their own state.
- `sb-tree`: selected rows and the open arrows stay visible in forced colours.
- The gallery's "live demo" hint sits on the preview's top edge instead of covering the first item of a demo, and screen readers skip it.

## [0.6.0] - 2026-10-01

Time of day and time zones in the date picker; rich cells, a column picker and exports in the data table; keyboard focus that survives the virtual scroll's windows; copying without the Clipboard API; a shadow token for every overlay; and four more Rocket fixes, filed upstream.

### Added

- `sb-relative-time` takes `time-zone`, an IANA name for the date on hover, the threshold date and the day count, so a page that shows its times in the server's zone says "yesterday" by the server's calendar. The date on hover follows `title-lang` (`auto` is the browser's language), and `title-style="numeric"` shows it as numbers with seconds, like `toLocaleString()`.
- Every overlay's drop shadow comes from `--sb-shadow-overlay`, so a theme can soften or drop them all: `sb-popover`, `sb-select`'s list, `sb-dropdown`'s menu, `sb-date-picker`'s calendar, `sb-data-table`'s column picker, `sb-modal`, `sb-drawer`, `sb-tooltip`, `sb-toast` and `sb-theme-switch`'s menu. Its value is one shadow without spread (some of them draw it with `drop-shadow()`), or `none`; each keeps its own shadow when the token is unset.
- `sb-date-picker` takes `time`: a time row under the calendar, in `step`s (minutes by default, down to seconds), and an Apply button that commits the date and the time together; a form gets the value like a `datetime-local` field. With `time-zone`, it shows and reads the wall clock in an IANA zone and the value is an RFC 3339 instant with that zone's offset. Daylight saving gaps and overlaps resolve the way Temporal does.
- `sb-data-table` cells can be rich: a link, a value with a muted suffix, or a badge (`{value, text, suffix, href, tone}`). Their text is never markup, and only `http`, `https` and `mailto` links are kept; `sb-cell-activate` reports a link's click. `hidden-columns` hides columns, which the server owns, and `column-picker` lets the user choose them (`sb-columns`, never pending). `requestExport()` emits `sb-export` with the order, the shown columns and the selection; the docs' star catalog answers it with a CSV or JSON download (`GET /demo/data/rows/export`, rate limited).

### Changed

- The patched Rocket build has four more fixes, twelve in all (`patches/rocket`). Each is filed upstream, with its repro page in `docs/repro/`.
  - [#1224](https://github.com/starfederation/datastar/issues/1224): a light component renders inside a `data-ignore-morph` ancestor instead of drawing nothing.
  - [#1225](https://github.com/starfederation/datastar/issues/1225): a removed element's mount root leaves the observed roots, so removed elements can be collected.
  - [#1226](https://github.com/starfederation/datastar/issues/1226): a definition that arrives after Datastar's first pass still applies the shadow host's light children.
  - [#1227](https://github.com/starfederation/datastar/issues/1227): the pending-host observer scans a parent once per batch, not once per moved child, so reordering 1,000 rows no longer takes seconds.
- `docs/repro/rocket-morph-ids/` shows a quiet case of [#1209](https://github.com/starfederation/datastar/issues/1209): a Rocket element inserted ahead of keyed moves breaks them without throwing, and only 0008's restored id maps fix it. A comment for #1209 is drafted in `docs/upstream/08`, not posted.

### Fixed

- `sb-copy-button` copies where the Clipboard API is missing or refuses (plain HTTP, a permissions policy): through a hidden textarea in its own shadow root, and as a last resort it selects the text in a panel and says which keys copy it. `sb-copy` tells which way it went (`method`), and `sb-copy-error` is cancelable; cancelling it keeps the old "failed" state.
- Pages work over plain HTTP: the tab id comes from `crypto.getRandomValues`, which non-secure contexts have, instead of `crypto.randomUUID`.
- `sb-relative-time`: where a daylight saving gap skips midnight (America/Santiago, America/Havana, Africa/Cairo), the day count turns at the jump instead of an hour before it.
- `sb-virtual-scroll` keeps the keyboard focus on the same item when a window arrives. The morph patches the items by position, so the focused element showed another item afterwards, or the focus fell to the page when the morph removed it; now Tab and Shift+Tab walk the items one at a time across windows, also when pressed the moment a window lands, and over links in rows that have a `tabindex` and over controls inside components (an `sb-checkbox`). An item scrolled out of the window leaves the focus on the scroller until a window brings it back, a new list that ends before the focused item gives the focus to its last item (an empty one to the scroller), and a control in the `header` slot takes the focus without scrolling the list.

## [0.5.0] - 2026-09-29

Seven new components (a drawer, a popover, checkboxes, a date picker, a virtual scroll and a data table), docs that show the real server code behind their demos, and Starbase's pages on a patched Rocket until its fixes land upstream.

### Added

- `sb-drawer`: a `<dialog>` panel that slides in from the start, end, top or bottom edge, modal or not (`modal="false"`), with a `header` slot, a scrolling body and a fixed footer. The server owns `open` as on `sb-modal`; `show()`, `hide()` and `sb-open` / `sb-close {reason, value}` are the page's.
- `sb-popover`: a panel anchored to a trigger, as a click dialog or a hover card (WCAG 1.4.13), in the top layer. It has 12 logical placements that flip and shift to stay on screen (CSS anchor positioning, with a JS fallback), an optional pixel arrow, and a server-owned `open`.
- `sb-checkbox`, a pixel checkbox with a label and a mixed state (`indeterminate`), and `sb-checkbox-group`, several choices as one JSON array value from `options` or `<sb-check>` children, with an optional select-all. Both follow the command contract and submit like native checkboxes.
- `sb-date-picker`: a date field with a calendar in a popover (or `inline`), for one ISO date or a `{start, end}` range committed as one value. It shows and reads dates in the page's language, starts the week on the locale's first day, takes `min`, `max` and `disabled-dates` from the server, and emits `sb-month`, so a page can send each month's disabled dates when they are needed.
- `sb-virtual-scroll`: a list of any length that holds only the rows in view. The server renders each window as plain HTML (`sb-window {offset, count}`), and the list has a sticky `header` slot, `columns` for grids and `scrollToIndex()`. A server that answers fewer rows than asked for (a page-size cap) still fills the view.
- `sb-data-table`: a table that scrolls in `sb-virtual-scroll`, with a sticky header, sorting, row selection as a command value (`selected`, `confirm`, `revert()`), `sb-row-activate` and the WAI-ARIA grid keyboard. A table that holds every row sorts it itself on a header click; one that holds a window asks the server (`sb-sort`).
- The new layers close innermost first on Escape, nested in each other or in `sb-modal`, `sb-dropdown` and `sb-select`.
- Docs show the real server code behind their demos. A fenced block named by its source (`go source=internal/web/demo.go#Server.demoTelemetry`) holds those declarations, `go tool task listings` fills it, and a test fails when it no longer matches the code; on the site it links to the file. The docs of `sb-tree`, `sb-select`, `sb-gauge`, `sb-meter`, `sb-sparkline`, `sb-pixel-board`, `sb-virtual-scroll` and `sb-data-table`, and "Commands and components" on the contribute page, have one.
- Demo data for long lists: a million-star catalog computed from each star's index (`GET /demo/data/list` renders windows of it for `sb-virtual-scroll`), and its first 100,000 stars in SQLite, sortable by every column (`GET /demo/data/rows` for `sb-data-table`; migration 009, seeded once at startup).
- Every component pull request gets a playground link for each revision, not only the ones the submission bot opens.

### Changed

- Starbase's pages run a patched build of Rocket: the v1.0.4 release with eight fixes, each filed upstream (`patches/rocket`, built into `static/vendor/datastar-rocket.js` by `go tool task vendor`). Install snippets load it too, pinned at `/c/datastar@<build>/datastar-rocket.js` and kept for good like component versions, so a page gets the same fixes; every component keeps working on the official release, and a patch goes once a Datastar release has its fix.
  - [#1217](https://github.com/starfederation/datastar/issues/1217): an effect that throws during disconnect no longer leaves the element dead.
  - [#1218](https://github.com/starfederation/datastar/issues/1218): moving an element keeps its state instead of running its setup again.
  - [#1219](https://github.com/starfederation/datastar/issues/1219): `bool` props follow HTML boolean attributes: `checked="checked"` reads as true, and false removes the attribute instead of writing `"false"`.
  - [#1220](https://github.com/starfederation/datastar/issues/1220): components can be form-associated.
  - [#1221](https://github.com/starfederation/datastar/issues/1221): `data-on:*__window` inside a shadow root goes with its element.
  - [#1222](https://github.com/starfederation/datastar/issues/1222): instances share one stylesheet per CSS text instead of parsing their own.
  - [#1223](https://github.com/starfederation/datastar/issues/1223): `observeProps` hears an attribute write that decodes to the current value.
  - [#1209](https://github.com/starfederation/datastar/issues/1209): a morph that starts inside another (a Rocket element rendering while the morph connects it) no longer breaks the outer one, so elements with Rocket components inside can have ids. Upstream fixed it for its next release without a public commit, so this one is Starbase's own fix.
- Gallery cards have ids again: a sort or a search moves them with their live previews instead of morphing one card into another.
- Go modules updated, among them SQLite (modernc 1.60.1) and brotli 1.2.5.
- The README shows a screenshot of the site instead of a mockup.

### Fixed

- `sb-modal`: a `data-sb-close` button in an `sb-drawer` nested in the modal closes only the drawer.
- Long dashes are gone from the components' docs.

### Known issues

- On the official v1.0.4, ids on repeated or reordered elements that contain Rocket components still break Datastar's morph ([#1209](https://github.com/starfederation/datastar/issues/1209)). The build the install snippets load has the fix; with the official release, leave the ids off until a release has it.
- The form-like components are not form-associated yet ([#1220](https://github.com/starfederation/datastar/issues/1220)): validity and `required`, `<fieldset disabled>`, `<label for>` and the `form` attribute don't reach them. The patched build can declare form association, but the components keep joining forms with listeners until a release can, so they behave the same on the official release.

## [0.4.0] - 2026-09-25

A review of all 35 components: smaller downloads (the bundle every page loads is 22% smaller), about a hundred bugs fixed, form participation for the form-like components, and browser tests for the value contract, forms and shrinking.

### Changed

- Component modules are shrunk before they are minified: the `.docs()` text, the `manifest:` block passed to `rocket()`, and comments and needless whitespace in CSS and HTML templates no longer ship. Modules are 18% smaller and the bundle 16%. Every component gets a new version once (the shrinking is part of the version hash), so pinned URLs keep working and the new files replace nothing. `manifest.json` is now published from the readable modules.
- `sb-code-editor` loads Prism only when an editor highlights, so the bundle every page loads is 7.2 kB smaller; code shows uncoloured until it arrives. Prism is rebuilt from its language components (0.9 kB less, identical highlighting).
- Size tables and the playground's size line no longer count a component as its own dependency (`sb-dropdown` showed 15.8 kB "with deps" for a 7.9 kB module) or a file only the docs' examples load (`sb-autoloader`'s `demo-badge.js`).
- Altogether, `/c/bundle.js` shrinks from 67.1 kB to 52.7 kB (brotli) and the catalog's modules from 86.2 kB to 75.1 kB, while fixing everything below and adding form participation.
- The server can clear a value it never set: `value=""` (or `value="0"`, `checked="false"`, `open="false"`) sent to an element rendered without that attribute now wins in `sb-code-editor`, `sb-dropdown`, `sb-input`, `sb-radio-group`, `sb-rating`, `sb-select`, `sb-slider`, `sb-toggle` and `sb-tree`; Rocket used to ignore it, since the decoded value didn't change. A removed attribute is still ignored, and a browser test checks both for every value component.
- Forced colours (Windows High Contrast): focus rings, carets, checks, tracks, icons, status lights and the chosen item stay visible in `sb-alert`, `sb-busy`, `sb-button`, `sb-card`, `sb-code-playground`, `sb-copy-button`, `sb-details`, `sb-dropdown`, `sb-input`, `sb-meter`, `sb-pixel-board`, `sb-radio-group`, `sb-select`, `sb-slider`, `sb-tabs`, `sb-theme-switch` and `sb-toggle`. Some of them used to vanish.
- The `hidden` attribute hides every component, also on pages without a `[hidden]` reset: most set their own `display`, which beat the browser's rule.
- `disabled="false"` (what `el.disabled = false` writes) no longer dims a component or blocks its clicks: `sb-button` (and `loading="false"`), `sb-dropdown`, `sb-radio-group`, `sb-rating`, `sb-select`, `sb-slider` and `sb-toggle`.
- Right-to-left pages: fills, carets, focus bars, close buttons, tips and arrow keys follow the reading direction in `sb-alert`, `sb-busy`, `sb-copy-button`, `sb-details`, `sb-dropdown`, `sb-input`, `sb-odometer`, `sb-radio-group`, `sb-range`, `sb-rating`, `sb-select`, `sb-slider`, `sb-tabs`, `sb-theme-switch`, `sb-toast`, `sb-toggle` and `sb-tooltip`. For example, `sb-rating` fills half units from the start side, `sb-tooltip` centres top and bottom tips on the trigger, and `sb-odometer` keeps its digits in left-to-right order.
- Canvas components follow every theme change: `sb-gauge` and `sb-sparkline` repaint whenever a colour token changes, from any cause (a theme scoped to a container, a class, `light-dark()`, forced colours), not only on a theme-switch pick. A still `sb-nebula` or `sb-starfield` (speed 0 or reduced motion) repaints on a theme change or when the system turns light or dark, and `sb-echarts`' pie and funnel labels follow the theme too.
- A removed `sb-echarts`, `sb-gauge` or `sb-sparkline` no longer throws on every later theme change: their window listeners outlived the element.
- An invalid `lang` (`en_US`, `de_DE`, a stray space) no longer blanks `sb-count-up`, `sb-echarts`, `sb-odometer` or `sb-relative-time`: an underscore is read as a hyphen (`de_DE` is German), and other invalid tags fall back to the browser's locale. The first three also find the page's `lang` from inside another component's shadow root, and `sb-echarts` follows a changed `lang`.
- A token's fallback (what a component uses on a page without Starbase's tokens) is the same in every component, and a test keeps it so: `--sb-surface-raised` in `sb-dropdown` and `sb-toast`, `--sb-surface-hover` in `sb-button`, `--sb-danger` in `sb-copy-button` and `--sb-radius-sm` (6px) in `sb-tree` had their own.
- Form-like components take part in the `<form>` they sit in: `sb-code-editor`, `sb-input`, `sb-radio-group`, `sb-range`, `sb-rating`, `sb-select`, `sb-slider` and `sb-toggle` submit their value under their `name` the way their native counterparts do (a toggle sends `name=on` only when on, a multiple select one entry per pick, a radio group nothing until a choice is picked, a range its `{start, end}` JSON), so native submits, `new FormData(form)` and Datastar's `contentType: 'form'` include them, and a form reset brings back the server's value (a reset the page cancels leaves them alone). They are not form-associated elements yet, because Rocket can't declare one, so validity, `<fieldset disabled>`, `<label for>` and the `form` attribute don't reach them; each README's Forms section says what works. `sb-input` and `sb-code-editor` get a `disabled` prop. `sb-tree` stays commands-only, and `sb-button` neither submits nor resets a form.
- `sb-tabs` emits `input` on every move, and `change`, `sb-change` and `sb-tab-change` only on commit (the last two fired on every arrow key). `sb-change`'s detail now carries the tab's `label`. A click commits at once, the arrow keys, Home and End after a 250 ms pause, so running through the tabs sends one command instead of one per tab.
- `sb-input` takes `rev`: when it changes, the server's value wins even if it is the same, so a command the server normalises back to the stored value (or ignores) no longer leaves the field pending. The Showcase call sign uses it.
- `sb-busy` no longer sets `aria-busy` on itself: on an ancestor of its status region it could hold the announcement back, and a morph stripped it. Set it on the content that is loading; `:state(busy)` stays the styling hook.
- `sb-modal` ignores a removed `open` attribute, like the other server-driven attributes: to close, the server sends `open="false"`. Inline panels no longer show a close button that did nothing, the close button is part `close`, and the corners follow the theme's `--sb-radius`.
- `sb-meter`'s default warn and danger thresholds are 70% and 90% of the way from `min` to `max` instead of the absolute values 70 and 90 (the same on a 0 to 100 meter). Its tone is `:state(ok|warn|danger)`, and its blocks are part `segment`, lit ones also `lit`.
- `sb-dropdown`'s `menu` part (with `role="menu"`) is now the panel inside each level's popover, which casts the drop shadow. Its Styling docs set tokens on the element, since a token set on `::part(menu)` never reached the panel.
- `sb-toast` identifies a toast without an `id` by its message (`#2`, `#3`… for repeats), which is the id `sb-dismiss` reports, so dismissing the first plain-string toast no longer hides the next one. `sb-dismiss` fires after the toast is hidden locally.
- New hooks: `sb-alert` has an `icon` slot (in place of the status light) and `:state(closed)`, and `host.open` reads and sets whether it shows; `sb-qr-code`'s "Too much data" is an `error` slot in an `error` part, to translate and restyle it; `sb-sparkline` and `sb-starfield` take a `label` for their accessible name (`label=""` makes a starfield decoration); `sb-range`'s thumbs follow `--sb-slider-thumb` and `--sb-slider-thumb-edge`, like `sb-slider`'s; `sb-tooltip` stacks at `--sb-z-tooltip` (default 70).

### Fixed

- `sb-alert` comes back when the server changes its `open` attribute after a dismissal (unchanged markup keeps the dismissal), and a closed alert no longer leaves an empty gap in a grid or flex stack. Headings meet WCAG AA contrast on light themes, and long URLs wrap instead of pushing the close button out of the box.
- `sb-autoloader`'s `sb-ready` and `el.ready` wait until every component on the page at startup has loaded or failed (they fired at the timeout, with a wrong `loaded` count; `timeout` now only lifts the cloak), once per loader, also after a morph moves it. A module that doesn't define its tag is reported (`sb-load-error`) instead of blocking that tag for good, a failed module is fetched again when its tag reappears, and `el.load(tag)` and `el.discover(root)` return promises.
- `sb-busy` no longer stays up forever when the element that fired a request is replaced or removed before the response (a Delete button whose row the response removes). Its label is announced when a wait starts, and one removed while up emits a last `sb-busy-change { busy: false }`.
- `sb-button` no longer traps the keyboard while loading (Tab, Escape and page shortcuts work; clicks, Enter and Space stay blocked). A disabled button ignores clicks, `el.click()` included, and they no longer reach the element behind it. `aria-label` reaches the inner button or link, so icon-only buttons have a name, and slotted icons no longer shrink to nothing.
- `sb-card` has a width of its own in flex rows, `auto` grid columns and fit-content layouts (it collapsed to 0 px), keeps inline markup in the flow of the text (block children now flow like a `<div>`, with their own margins), and collapses an empty body. It no longer clips tooltips that reach outside it or makes photos jagged, and in a linked card, footer actions and body links and buttons get their own clicks, and keyboard focus rings the whole card.
- `sb-code-editor`: Shift+Tab without a selection no longer selects the start of the line (the next keystroke deleted it), and Enter or Tab that confirm IME input are left to the IME. Code from a child `<script type="text/plain">` is the server's value (`confirm` is no longer pending on load, and `revert()` no longer empties the editor), edits survive a move, and the gutter keeps its width when a line overflows, so the code no longer jumps sideways while typing.
- `sb-code-playground`: an endless loop no longer kills the preview (on a page with several playgrounds, every preview); the runner stops it after a second and names the line. Runs no longer add browser history, 2000 `console.log` lines settle in well under a second instead of about 10 s, a fresh console no longer shows the previous run's lines, the editors' `change` and `sb-change` no longer escape, and the file tabs work with the keyboard.
- `sb-copy-button` re-renders only when `label` changes, not on every new `value` (a bound value can change on every keystroke), stays quiet when it is removed during a pending clipboard write, and its hover edge no longer fades on light themes.
- `sb-count-up` no longer counts again from `from` when it is moved, prints and saves to PDF with its final value instead of 0, and keeps room for its final value, so the text around it stays put while it counts.
- `sb-details` keeps its open state when app code moves it, like a native `<details>`, and panels in one `group` are exclusive from the first paint. Where `interpolate-size` is unsupported it opens and closes at once instead of stalling and then snapping.
- `sb-dropdown`: clicking a parent whose submenu opened on hover (or pressing Enter on it) keeps the submenu open and moves the focus into it, the focus follows the pointer so Enter chooses the row under it, type-ahead keeps the whole word and cycles on a repeated letter, and the drop shadow shows. A menu moved or removed while open sends `sb-close { reason: "api" }`.
- `sb-echarts`: `defineChartKind` and `setNumberFormat` work from any copy of the module (the README recipe failed with every install method), the unversioned `/c/echarts/` route serves the vendored ECharts file the readable module imports, and a chart whose kind isn't defined yet shows its fallback until it is. Axis tooltips show each series' own value for dataset options, the default legend and a slider `dataZoom` no longer cover the x-axis labels, resizing no longer breaks multi-grid layouts, polar, calendar and geo charts lose their phantom axes, and an option ECharts can't draw no longer blocks every later one. Charts without a fallback can be used from the keyboard: the arrow keys step through items with their tooltips, and Enter fires `sb-chart-click`.
- `sb-gauge` stops animating offscreen (live gauges repainted at 60 fps after you scrolled away), follows new `min` and `max` at once with `aria-valuenow` kept in range, and lights the bottom row at both ends of its arc.
- `sb-input`: Enter commits the value (`change` and `sb-change`), so a command runs on Enter and not only on blur, but not the Enter that confirms an input-method word. A new server value, `revert()` or a property write re-checks the field (a stale error stayed up), and a move keeps unsaved text with its pending and error state. Only the label names the field; the hint and the error describe it, and errors are announced politely.
- `sb-meter`'s cascade starts at the edge that moves, so a long bar no longer lags and a falling or fast-changing one leaves no lit blocks behind; any value above `min` lights a block, and only `max` lights them all. It is the meter itself for assistive technology, named by a host `aria-label`, and its label and number are no longer read twice.
- `sb-modal` no longer turns into an invisible modal that blocks the whole page when the server opens it after the first render or a prop changes while it is open, and switching `inline` at runtime no longer crashes. A `data-sb-close` button in a nested modal closes only its own dialog, a text selection released over the backdrop no longer closes it, and the server can close a dialog opened with `show()`.
- `sb-nebula` stays alive when it is moved in the DOM (it went blank for good), no longer flashes black while resized, and shows its still glow after losing its WebGL context. Any seed gives a sky (seeds wrap at 101; 0 to 100 are unchanged), light themes keep a dark sky instead of black blotches, and `label=""` makes it decoration.
- `sb-odometer`: below zero the wheels turn the way the digits count (−15 → −13 rolls back two instead of on through eight), a value that arrives mid-turn rolls on from where the wheel is instead of jumping, copying a selection copies the value instead of every wheel's digits, and `drum="false"` draws flat wheels.
- `sb-pixel-board` keeps working, drawing included, after a morph or re-attach (removing it threw, and so did every later paint). It paints only with the primary button of one pointer (a right click painted, and two fingers drew a line), sends at most 60 cells per `sb-paint`, lets a finger scroll the page over a `readonly` board, and its palette is one tab stop. The README's example uses `requestCancellation: 'disabled'`, so a copy no longer drops pixels mid-stroke.
- `sb-qr-code` with `accent` caps the corner squares' lightness, so codes scan on themes with a light brand colour (Terminal's green decoded in 0 of 8 tries). Text with a lone surrogate (cut mid-emoji) encodes instead of showing "Too much data", and a fractional `border` is rounded to whole modules instead of clipping the code.
- `sb-radio-group` no longer takes the focus back (and scrolls the page to itself) after a click elsewhere, and its disabled choices can no longer take the tab stop from a click. It is the radiogroup itself, so a page's `aria-label` or `aria-labelledby` names it, and arrow keys with Alt, Ctrl or Meta are left to the browser.
- `sb-range`'s track and fill no longer disappear after a prop change or a confirmed command. Values snap to `step` like the thumbs, a server update of `min`/`max` with `value` keeps the server's range in either attribute order, a `null` start or end means `min`/`max` (it collapsed to 0), thumbs that meet can be dragged apart either way, and the focused thumb shows a ring.
- `sb-rating` with `clearable` no longer clears when an arrow key or End is pressed at the maximum, and a change shows at once while the pointer rests on the row. On touch a vertical swipe scrolls the page and a drag along the row picks a value, a server update that raises `max` with `value` keeps the value, and a `readonly` rating announces its value ("4.5 of 5").
- `sb-relative-time` no longer goes stale on future times ("in 1 hour" stayed until only half an hour was left), counts days by calendar date in the viewer's time zone (so "yesterday" is the date before today), switches at `threshold` in both directions, says "1 year ago" from about 350 days, and reads `datetime="2026"` as a year, not Unix seconds.
- `sb-select`: a disabled select is out of the tab order and ignores keys, an empty one shows no clear button, and reading its value no longer makes it pending. A remote select no longer lists old results under "Type to search" or spins forever when an answer changes nothing. Without `searchable` or `remote` it opens and picks with Space and jumps to typed letters, its status messages are announced, and removing a focused select no longer throws.
- `sb-slider` no longer loses its track after a re-render (a server echo, a change to `unit`, `disabled` or `ticks`), and with `confirm` a held arrow key no longer loses steps to older echoes. It has an accessible name (`label` or `aria-label`), its value text and fill follow `unit`, `step`, `min` and `max`, and server values snap to `step` like the thumb.
- `sb-sparkline`'s height no longer depends on `length` (the line is `--sb-sparkline-height` tall, 2.25rem by default, with square pixels), its area sits under the stepped line, and toggling `show-value` no longer blanks it. Push mode ignores a removed or re-sent `value`, keeps its history across a move, and trims when `length` shrinks.
- `sb-starfield`'s still frame (speed 0 or reduced motion) shows every star and no longer adds stars on each repaint, and it no longer blanks while it is resized.
- `sb-tabs` shows its focus ring on the selected tab, and a `selected` past the last tab selects the last one (none was selected, which took the tab list out of the tab order). `el.selected` is the live index and a write no longer reflects to the attribute (a morph reset it), so `data-bind` works. Panel slots keep letters and digits in any script, the strip no longer overflows its container by 10 px, and the host's `aria-label` names the tab list.
- `sb-theme-switch`: removing or moving a switch no longer throws, the menu's arrow keys apply each theme without closing it, and focus goes back to the button. A switch whose list lacks the saved theme no longer resets the page to auto, it follows later `themes` and `labels` changes, and the menu opens centred instead of in the top-left corner in browsers without anchor positioning.
- `sb-toast`'s countdown bar shows the real remaining time, new toasts enter at top placements and when the stack is full, and a dismissed toast fades out even when the page drops it at once. Dismissing with the mouse no longer pauses every other countdown, keyboard focus stays with its toast as the stack changes, `clear()` also dismisses toasts waiting behind `max`, and the drop shadow shows.
- `sb-toggle`'s label takes the colour of the text around it (it was unreadable on light pages without Starbase's tokens), an on toggle's knob uses `--sb-text-on-brand` and stays readable on the brand track (Terminal: 1.28:1 → 12.46:1), `aria-label` names the switch, and a moved toggle keeps its state and pending mark.
- `sb-tooltip`'s hidden tips are no longer read as stray text, and a shown tip is announced. Escape dismisses it wherever the focus is, the pointer passing over a focused trigger no longer hides its tip, and a shown tip takes the pointer, so it can be hovered (WCAG 1.4.13) and covers what is under it. A tooltip without content no longer shows an empty box.
- `sb-tree` no longer takes the focus back (and scrolls the page to itself) when the server updates it after a click elsewhere, puts Tab on the selected item instead of the first row, and no longer stays "Loading" for good when a lazy branch's children arrive in `items`. In multiple mode the same selection in another order is no longer pending, and choosing the selected item again sends nothing.
- `sb-voxel`: a new `yaw` or `pitch` from the page replaces the user's turn, so sliders and a write-back of `sb-orbit` stay in step. Only the first finger and the main mouse button drag (a pinch or a right click spun the model), `sb-orbit` fires once per turn, the pitch stops at ±89° without a dead zone, and the planet draws about 30% faster. In its docs and its Playground, the angle sliders follow a drag (a new `sync:` option in a component's `playground:` front matter).
- Component pages: switching a boolean control off in the Playground switches the preview off too (e.g. `sb-toggle`'s `checked`), so it matches the markup shown.
- The site's autoloader no longer waits forever for a module that loads but never defines its tag: after 10 s it reports it, so `ready` and the cloak don't hang on it. Mission Control's altitude chart has an accessible name, and its starfield is decoration for screen readers.

### Known issues

- Datastar's morph is not re-entrant with Rocket components that are reordered by id ([starfederation/datastar#1209](https://github.com/starfederation/datastar/issues/1209), still open). Starbase avoids the pattern.
- The form-like components are not form-associated yet (Rocket can't declare it): validity and `required`, `<fieldset disabled>`, `<label for>` and the `form` attribute don't reach them.
- Rocket's `observeProps` ignores an attribute write whose decoded value is unchanged; the value components watch their value attribute themselves. A reproduction is in `docs/repro/rocket-observeprops-equal-value/`.

## [0.3.0] - 2026-09-24

Nine new components (35 in total), leaner delivery (minified modules, one precompressed bundle, brotli -11 everywhere), installation as tabs with pinned integrity, a Styling section for every component, and live sizes in the playground.

### Added

- **9 new components** (26 → 35; 34 in the gallery, since `sb-code-playground` is now unlisted):
  - `sb-dropdown`: an actions menu whose items are commands (`sb-select {name, value}`), with submenus up to five levels, and radio groups for a menu that shows a current choice, also in its trigger. A native `popover` in the top layer, placed with CSS anchor positioning.
  - `sb-radio-group`: one choice out of a handful, with pixel radios, under the command contract. Choices come from `sb-radio` children or from the server's `options`, and the keyboard stays put when the server drops the focused choice.
  - `sb-details`: a disclosure that animates to its content's height, alone or as an exclusive accordion (`group`), built on a native `<details>`. `open` is view state the server may own.
  - `sb-toast`: a toast region the server fills. It stacks, announces and dismisses the server's list, while closing, countdowns and pausing stay with the viewer, so a morph never brings back a closed toast.
  - `sb-busy`: a spinner, bar or skeleton that shows itself while the Datastar requests it watches are in flight (no signal needed), or while the server says `busy`.
  - `sb-odometer`: a number that rolls its digit wheels to each new value. Only the digits that change turn, each the way the number moves (over the top when it climbs), separators follow the locale, and `drum` draws the wheels as 3D cylinders. Screen readers get the value once, as text. From Libretto's live-drive readout.
  - `sb-echarts`: Apache ECharts driven by an option the server sends as JSON. Colours come from the `--sb-*` tokens and follow a theme change without restarting, numbers and dates follow the page's language, and a slotted table is the fallback for readers without the chart. ECharts 6.1.0 is vendored unmodified from npm and loaded only when a chart comes near the screen. From Libretto, where it draws every chart.
  - `sb-count-up`: counts a number up the first time it is on screen, and on from where it stands when the server sends a new one. The server's text inside is what search engines and people without JavaScript see. From libretto.ch.
  - `sb-autoloader`: the site's autoloader as a component, for any web components: a tag map and/or a URL pattern, loading each tag the first time it appears (morphs included), with dependencies and an optional un-cloak.
- The playground shows what your component weighs while you type: its `component.js` minified and compressed at brotli -11 (what a page downloads), with the components it renders and the files it imports, plus the minified and raw sizes. The server measures each edit with the same esbuild and brotli settings as the catalog, so the numbers match the component pages' size tables. When the code doesn't parse, the last good numbers stay, dimmed. On a narrow screen the line keeps only the downloaded size. `sb-code-playground` takes extra content for its top bar (`slot="bar"`).
- Every component's docs have a Styling section, like `sb-gauge`'s: size, fonts, colour tokens and parts, reachable from the page's CSS (no shadow `mode` changes or `@import`s), with a live example. A test checks that every `::part()` and `--sb-…` property a section names exists in the component's source. `sb-echarts`' Theming section is folded into it.
- More styling hooks, each documented in its Styling section and unchanged by default: `sb-card` has a `heading` part, `sb-alert` `heading` and `message`; the selected tab (`sb-tabs`) and row (`sb-tree`) are also part `selected`, following the selection; `sb-theme-switch`'s options are part `option` (`option selected` when chosen); `--sb-code-editor-font-size`, `--sb-slider-thumb` / `--sb-slider-thumb-edge`, `--sb-toggle-knob` and `--sb-pixel-board-grid`; `sb-copy-button`'s icon scales with the button.
- `sb-button` takes `loading`: an inline pixel spinner (the same one `sb-busy` draws), clicks and Enter blocked against double submits, `aria-busy`, and focus kept. It costs no space until it is loading; bind it to `data-indicator`.
- `sb-theme-switch` takes a `domain`, so one theme choice can cover every subdomain. A domain the browser refuses falls back to this host instead of dropping the choice silently.
- `sb-theme-change` carries `scheme` (`"light"` or `"dark"`): what the page now paints in, worked out from the theme's own `color-scheme`, so code that draws needs no list of theme names. The theme switch's docs gain a section on following the theme from a canvas.

### Changed

- Components follow your page's font. Where one uses a font token (`sb-gauge`'s value, `sb-button variant="pixel"`, `sb-echarts`), it now falls back to the page's font instead of a hard-coded monospace, so outside Starbase they match the page without any configuration. `sb-gauge`'s value and label now scale with `--sb-gauge-size`, and its docs have a Styling section.
- Pages load every component as one file (`/c/bundle.js`, 66 kB) instead of one module per component. Measured on production over slow 4G, a visit that includes the homepage is 250 to 450 ms faster, at the cost of about 265 ms for a visitor who only sees one component page. Once the bundle grows past 100 kB (brotli), pages go back to the autoloader on their own.
- The Themes page remembers the previewed theme and the 8-bit switch for the session: they carry across pages and browser tabs, and render from the first paint. The gallery's sort is a session default too: a sort in the URL still wins (shared links show what was shared); without one, the gallery uses the last sort you chose. Search and category keep the sort and never change the default.
- Installation snippets end with a copyable `usage:` instead of the gallery card's `preview:`. It is a new optional front-matter field: the smallest markup that shows how you'd use the component in your own page (no card sizing, demo signals or timers, forced `open`, or images that only exist on Starbase), with `preview:` as the fallback. 30 components have one; a copied `sb-theme-switch`, for one, now themes the page instead of a demo attribute. A test keeps demo wiring and Starbase-only paths out of every component's installation markup.
- Assets are served precompressed at brotli -11 (gzip -9 as the fallback) instead of being compressed per request at level 5: every component module, the autoloader, the CSS bundles, the vendored Datastar build and the art. The size tables now show exactly the bytes a browser receives.
- Installation on component pages is four tabs instead of one long block: Autoloader (the default), This component (its minified module pinned with its frozen integrity, plus every component it renders), Pinned (today's catalog snapshot with an integrity import map) and Self-host (each file's minified and readable link with its size, and an import map at your own Datastar). Each tab has one sentence and a snippet that is exactly what to paste, with its own copy button. The chosen tab is remembered for the session, across component pages and browser tabs, through a new kind of state: session preferences (`session_prefs`), for choices that should outlive a page.
- Component modules are minified (esbuild) next to the readable source: every `x.js` has an `x.min.js`, and the autoloader and the site load those: about 23% less over the wire across the catalog. The readable file stays the default URL for the docs and the playground. Minified bytes are frozen per version, so an esbuild upgrade can never change a pinned URL. Size tables add a minified column, and gallery cards show the minified size.
- `sb-code-playground` is no longer listed in the gallery: it is the machinery behind `/playground` rather than a community component. It stays served, versioned and documented, through a new `unlisted:` front-matter flag.
- The main domain is now [starbase.zweiundeins.gmbh](https://starbase.zweiundeins.gmbh); rocket.libretto.ch redirects there.
- Live demos stand on a pixel grid: in the gallery the preview panel is visibly the component itself (and says "live demo" on hover), which is why it is the one part of a card that isn't the link to the component page. Demo stages in the docs use the same grid.

### Fixed

- `sb-code-editor`'s highlighted text no longer drifts away from the caret and the line numbers: the `<code>` inside it had the browser's own monospace font, a second font that made every line 1 px taller (two rows off after 40 lines). It takes the editor's font, size and line height now, and a browser test (`TestCodeEditorLinesAlign`) measures the first and the last line against the caret and the gutter at two sizes. `sb-theme-switch`'s select arrow follows the theme (it was a fixed light grey, faint on light themes), and `sb-pixel-board`'s grid lines follow the blank cell colour, so they show on a light board.
- `sb-gauge`, `sb-sparkline` and `sb-echarts` no longer pull in `sb-theme-switch`: a comment mentioning it was read as a dependency, so the autoloader loaded it, the size tables counted it and the install tab added a script for it. Dependencies are now found in the minified module, where comments are gone.
- Installation tabs: "This component" now pins everything it loads through the import map's `integrity` (a script tag covers only its own file, so code-editor's Prism was unchecked), and already-minified vendored files are no longer renamed to a non-existent `.min.min.js`, which had dropped ECharts from the Pinned tab's integrity and broken its Self-host link.
- `sb-echarts` wrote a missing value as “undefined” in tooltips and labels (its number formatter stringified whatever it was given); it now writes “-”, as ECharts does. Axis tooltips also leave out the series that have no value at the hovered point (a projection before it starts, costs in a month not yet lived) instead of listing them as empty rows; an option with its own formatter keeps it.
- `sb-odometer` `drum`: a digit sits high in its line box, so on a drum each rode above its face's centre and the neighbour above slid out of the window while the one below slid in. Digits and separators are trimmed to the cap height (`text-box`) and centred, so both neighbours show and the decimal mark keeps the baseline.
- `sb-sparkline` and `sb-gauge` kept the old theme's colours after a pick on the theme switch (and after the system flipped under "auto") until their data next changed: they read colours at paint time but were never asked to paint. They now repaint on `sb-theme-change` and on `prefers-color-scheme` changes.
- `sb-tree` lost the keyboard when the server dropped the focused row: the morph parks a row before removing it, so the focusout looked like the user leaving. Focus now moves to the neighbouring row, and is only given up when it really went somewhere else.
- Two console errors when the gallery's search morph removed a card: `sb-nebula` freed its GPU context in cleanup, which fired `webglcontextlost` after Rocket had torn the element down (the context events are wired with `addEventListener` now), and `sb-select`'s computed label read its chips signal while it was already gone.

### Security

- Dependencies updated (brotli 1.2.4, x/text 0.42), the container base image moved to distroless Debian 13, and Dependabot now watches the Dockerfile as well as the actions and Go modules.

### Known issues

- Datastar's morph is not re-entrant with Rocket components that are reordered by id ([starfederation/datastar#1209](https://github.com/starfederation/datastar/issues/1209), still open). Starbase avoids the pattern.
- Rocket's `observeProps` ignores an attribute write whose decoded value is unchanged, so a server can't clear a value the user edited locally by re-sending the old one. Components that need it watch the attribute themselves; a reproduction is in `docs/repro/rocket-observeprops-equal-value/`.

## [0.2.0] - 2026-09-22

Eight new components (26 in total), a command contract that makes every value component CQRS-ready, continuous deployment, and a security, performance and SEO pass.

### Added

- **8 new components** (18 → 26):
  - `sb-nebula`: a drifting WebGL nebula in dithered pixels. The first component that came in through the submission bot.
  - `sb-theme-switch`: auto, dark or light (or any themes), as radio buttons, a select or a header menu. It remembers the choice in a cookie, so the server renders the theme before the first paint (no flash). The Starbase header uses it for the site's own themes, with "auto" following the system (Deep Space or Daylight).
  - `sb-rating`: pixel hearts or stars for a score, with half steps, hover preview and keys.
  - `sb-relative-time`: "3 minutes ago" that stays current, in any language, with a server fallback.
  - `sb-qr-code`: pixel QR codes for any text or URL, with optional brand-coloured corners (uqr, vendored and verified).
  - `sb-tree`: a keyboard-friendly tree whose branches load lazily from the server; `expanded` and `loaded` are props the server can morph.
  - `sb-select`: filter, pick several, or autocomplete from the server through a `results` prop.
  - `sb-range`: a two-thumb slider whose `{start, end}` is one value, committed as one command.
- **Command contract** for value components (input, slider, toggle, code editor, tabs, rating, tree, select, range): a `name` prop and `sb-change {name, value}` on commit, ready to post as a command. With `confirm`, `:state(pending)` marks an edit the server hasn't confirmed, and `revert()` returns to the server's value after a rejected command. The Showcase demonstrates the loop (pending, a server-normalized value, a rejected command).
- **Example dataset** (a seeded universe of galaxies, systems, planets and moons) with generic demo endpoints, `/demo/data/children` and `/demo/data/search`, for docs and playground demos (`into=` names the signal, `delay=` simulates latency).
- **Component sizes:** gallery cards show the download size (brotli, including the components it renders), and component pages have a Size table with original, gzip and brotli sizes for each file and each rendered component, plus a total. Datastar and Rocket are not counted.
- **Continuous deployment:** after CI passes on `main`, the Deploy workflow ships the binary over a single-purpose SSH key to `starbase-deploy`, which verifies it, checks `/healthz` and rolls back if the new version isn't healthy. The unit, env and Caddy files are in `deploy/`.
- **Vendored libraries:** a submission from a repository brings along every file the component imports relatively (up to 2 MB each), listed with its license banner in the PR. Imports are checked strictly: `'datastar'` or files in the component's folder, never URLs or bare packages.
- **Submission pull requests** get a playground preview link for every revision (`/playground?preview=<commit>/<slug>`) and a list of similar existing components, to spot duplicates before merging. When the pull request step fails, the bot tells the author on the issue.
- **Opt out of the 8-bit look:** `--sb-notch` and `data-sb-style="smooth"` turn off pixel corners, notched frames and the pixel display font. The Themes page has a switch.
- **SEO:** `robots.txt`, a sitemap, canonical URLs, Open Graph and Twitter cards, JSON-LD (`WebSite` with search, `SoftwareSourceCode` per component) and PNG icons rendered from the pixel art.
- **Contribute guidelines** for component authors: the command contract, components with several values (one structured `value` per decision, view state and server data as separate props, `sb-<verb>` operations), and no optimistic updates (server results only come from the server's render; the user's own input stays, marked pending).

### Changed

- The server can set every component's value: a `value`/`checked` attribute the server changes wins over local edits, while re-sent identical markup leaves edits alone. Removed attributes are ignored (morphs also strip reflected ones), so to clear, send `value=""` / `checked="false"`. The manual pre-upgrade property adoption and the dirty flags are gone (Rocket replays those writes itself).
- `sb-alert` has an `open` prop, so the server can hide and re-show it. `sb-theme-switch` draws its icons as CSS masks.
- The logo and the hero scene follow the site theme: they are inlined as SVG, and their themeable colours are `--sb-art-*` tokens. As standalone files (favicon) they keep the original colours.
- Performance: brotli, zstd or gzip for pages and text assets; one minified, hashed CSS bundle; hashed, preloaded fonts; immutable static files; pixel art drawn as one path per colour; lazy playground preview frames, and no layout shift on `/playground`.
- GitHub Actions updated to their Node 24 (LTS) majors.

### Fixed

- `sb-copy-button`: a refused clipboard write (no secure context, no permission, unfocused document) was silently ignored; it now shows "Copy failed" (`failed-label`) and emits `sb-copy-error {value, error}`. The result is announced through a `role="status"` region outside the button, and the tip is readable on light themes and no longer cut off on code blocks.
- Demo endpoints answer CORS preflights, so components in the playground sandbox (opaque origin) can load demo data with `@get`, e.g. the lazy tree.
- Playground: the preview theme picker applied the previous choice.
- The playground can run components that import their own files (e.g. `sb-code-editor` and its vendored Prism): relative imports resolve against the component's folder.
- Submissions from a playground link failed validation: the link was recorded as the component's `source:`, which must be a GitHub repository.
- The hero scene keeps its proportions at every width; `sb-theme-switch` icons line up with their labels; light-theme contrast fixes.

### Security

- Versioned, immutable component URLs (`/c/<slug>@<hash>/…`) and catalog snapshots (`/c/@<catalog>/autoloader.js`), with SHA-384 integrity for every file (`/c/@<catalog>/importmap.json`). Sites can pin exactly what they reviewed; browsers refuse any file that changed. Old versions keep working after later deploys.
- Vendored libraries are verified: `vendor.json` names each file's npm release, and the bot checks it byte for byte against the registry-verified tarball. Minified code that can't be verified is refused.
- The Starbase service listens on a Unix socket and is denied all of localhost (other services on a shared host), with a fully hardened systemd unit. `starbase-deploy` asks a new binary its version inside a network-less sandbox with a timeout.
- Pull request previews are limited to the repository's own submission branches; `script-src` is limited to `/static/` and `/c/`.
- Rate limits for snippet saves and painting (per session and per IP), and a cap on total snippet storage.
- CI: actions pinned to commit SHAs (Dependabot keeps them current), job timeouts, Chrome's sandbox kept on for submitted code, the bot's write-capable job re-validates what the build job produced, CODEOWNERS for vendored code, CI/CD and deploy files, and tests that keep the production environment to `deploy.yml`.

### Known issues

- Datastar's morph is not re-entrant with Rocket components that are reordered by id: reported upstream as [starfederation/datastar#1209](https://github.com/starfederation/datastar/issues/1209), with a minimal reproduction and a fix in `docs/repro/rocket-morph-reentrancy/`. Starbase avoids the pattern.

## [0.1.0] - 2026-09-21

The first release: a community gallery of Rocket web components for Datastar.

### Added

- **Gallery.** Categories with counts, realtime full-text search (SQLite FTS5), sorting, and live previews. Per-tab filter state is kept on the server and mirrored in the URL.
- **Component pages.** Rendered docs with live `html preview` examples and copyable source, API tables generated from Rocket manifests, an auto-generated props **Playground**, installation snippets and "Edit on GitHub".
- **18 components:** button, input, slider, toggle, alert, modal, tooltip, meter, card, tabs, copy-button, code-editor (Prism with Rocket-aware highlighting), code-playground, voxel (a software 3D renderer), starfield, gauge, sparkline and pixel-board.
- **Code playground.** Edit a component's JavaScript and HTML with a sandboxed live preview (opaque-origin iframe), a console, theme switching, share links, and "Submit as component".
- **Showcase.** Mission Control, a dashboard driven by server-pushed signals (`/demo/telemetry`), and a **multiplayer pixel board** with live presence.
- **Themes.** An Open-Props-style token system (`--sb-*`), with four themes that restyle every component through shadow DOM.
- **Submitting components without tools.** A GitHub issue form (paste code, link a repository, or paste a playground link) and a bot that validates the component, generates its manifest in headless Chrome, and opens a pull request.
- **Autoloader.** `/c/autoloader.js` loads `<sb-*>` components on first use, follows morphs, knows dependencies between components, and offers `ready` and `sb-cloak` against the flash of undefined elements.
- **Architecture.** CQRS throughout: commands answered with 204, a single SQLite writer that batches commands, one render stream per tab that re-renders the whole page, and Brotli across frames. GitHub sign-in for stars.
- **Tooling.** Live reload (air), `task manifests`, a component scaffolder, CI (tests, templ check, manifest freshness, govulncheck, cross-platform builds, container image) and a release workflow.

### Known issues

- Datastar's morph is not re-entrant with Rocket components that are reordered by id. See `docs/repro/rocket-morph-reentrancy/` for a minimal reproduction and a proposed upstream fix. Starbase avoids the pattern.

[Unreleased]: https://github.com/zweiundeins/starbase/compare/v0.13.0...HEAD
[0.13.0]: https://github.com/zweiundeins/starbase/compare/v0.12.1...v0.13.0
[0.12.1]: https://github.com/zweiundeins/starbase/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/zweiundeins/starbase/compare/v0.11.2...v0.12.0
[0.11.2]: https://github.com/zweiundeins/starbase/compare/v0.11.1...v0.11.2
[0.11.1]: https://github.com/zweiundeins/starbase/compare/v0.11.0...v0.11.1
[0.11.0]: https://github.com/zweiundeins/starbase/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/zweiundeins/starbase/compare/v0.9.0...v0.10.0
[0.9.0]: https://github.com/zweiundeins/starbase/compare/v0.8.0...v0.9.0
[0.8.0]: https://github.com/zweiundeins/starbase/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/zweiundeins/starbase/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/zweiundeins/starbase/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/zweiundeins/starbase/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/zweiundeins/starbase/compare/v0.3.0...v0.4.0
[0.3.0]: https://github.com/zweiundeins/starbase/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/zweiundeins/starbase/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/zweiundeins/starbase/releases/tag/v0.1.0
