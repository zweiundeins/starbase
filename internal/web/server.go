// Package web is the HTTP edge. It maps requests to queries (pages and their
// render streams) and to commands (short POSTs that return 204).
package web

import (
	"cmp"
	"context"
	"io/fs"
	"log/slog"
	"net/http"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github.com/zweiundeins/lith/edge"
	"github.com/zweiundeins/lith/live"
	"github.com/zweiundeins/lith/writer"

	"starbase/internal/catalog"
	"starbase/internal/config"
	"starbase/internal/queries"
	"starbase/internal/tscheck"
)

type Server struct {
	ctx      context.Context // cancelled on shutdown; ends the telemetry streams
	cfg      config.Config
	log      *slog.Logger
	writer   *writer.Writer
	hub      *live.Hub
	q        *queries.Queries
	catalog  *catalog.Catalog
	content  fs.FS
	assets   *assets
	oauth    *oauthConfig
	boot     string
	secure   bool
	sessions edge.Sessions

	cache        *renderCache // what pages render from the binary's content alone (rendercache.go)
	previews     *previewCache
	board        atomic.Pointer[boardCache]
	boardRegion  *region       // the Showcase's board, a view of its own
	paintLimit   *edge.Limiter // per session
	paintLimitIP *edge.Limiter
	saveLimit    *edge.Limiter // snippets, per session
	saveLimitIP  *edge.Limiter
	sizeLimit    *edge.Limiter // playground size line, per session
	sizeLimitIP  *edge.Limiter
	sizeMu       sync.Mutex
	sizes        map[[32]byte]map[string]any // playground code → $_size (playground_size.go)
	checker      *tscheck.Checker            // nil without an embedded compiler
	checkLimit   *edge.Limiter               // playground type checks, per session
	checkLimitIP *edge.Limiter
	checkMu      sync.Mutex
	checks       map[[32]byte][]tscheck.Diagnostic // playground code → its diagnostics (playground_check.go)

	transpileLimit *edge.Limiter         // the runner's TypeScript, per client (it has no session)
	transpiled     *live.Cache[[32]byte] // component.ts → the JSON answer (playground_transpile.go)

	exportLimit   *edge.Limiter // the star catalog's downloads, per session
	exportLimitIP *edge.Limiter
	exports       chan struct{} // the downloads streaming now, each holding a read connection

	uploads     uploadStore   // the upload demo's counters (demo_upload.go)
	uploadLimit *edge.Limiter // its new uploads, per client

	starsMu      sync.Mutex
	starsLongest queries.DemoStarLongest // the star catalog's longest values (starLongest), for starsTotal stars
	starsTotal   int

	tabs openTabs // the tabs with a render stream under way

	capWarn  quietWarn // clients at MaxStreamsPerClient
	roomWarn quietWarn // the streams' budget full: memory caps the streams
	fullWarn quietWarn // the hub at MaxStreams, a backstop
}

type Deps struct {
	Config   config.Config
	Log      *slog.Logger
	Writer   *writer.Writer
	Hub      *live.Hub
	Queries  *queries.Queries
	Catalog  *catalog.Catalog
	StaticFS fs.FS
	Content  fs.FS
	Checker  *tscheck.Checker // optional: the playground's type check
	// TabKeepalive is how often the rows of tabs with an open stream are
	// marked as touched (an hour when zero).
	TabKeepalive time.Duration
}

func New(ctx context.Context, d Deps) *Server {
	secure := strings.HasPrefix(d.Config.BaseURL, "https://")
	s := &Server{
		ctx:      ctx,
		cfg:      d.Config,
		log:      d.Log,
		writer:   d.Writer,
		hub:      d.Hub,
		q:        d.Queries,
		catalog:  d.Catalog,
		content:  d.Content,
		assets:   newAssets(d.StaticFS, d.Catalog, d.Config.Dev),
		boot:     strings.ToLower(randomToken(6)),
		secure:   secure,
		sessions: edge.Sessions{Secure: secure, Accept: legacySessionID.MatchString},

		paintLimit:   edge.NewLimiter(20, 60), // pixels per second, burst
		paintLimitIP: edge.NewLimiter(60, 180),
		saveLimit:    edge.NewLimiter(0.1, 10), // snippet saves: 6 a minute
		saveLimitIP:  edge.NewLimiter(0.5, 30),
		sizeLimit:    edge.NewLimiter(3, 20), // size measurements: the client debounces edits
		sizeLimitIP:  edge.NewLimiter(10, 60),
		sizes:        map[[32]byte]map[string]any{},
		checker:      d.Checker,
		checkLimit:   edge.NewLimiter(3, 20), // like sizes: after debounced edits and runs
		checkLimitIP: edge.NewLimiter(10, 60),
		checks:       map[[32]byte][]tscheck.Diagnostic{},
		previews:     newPreviewCache(d.Config.RepoURL, d.Config.GitHubToken),

		transpileLimit: edge.NewLimiter(5, 40), // once per run
		transpiled:     live.NewCache[[32]byte](4 << 20),

		exportLimit:   edge.NewLimiter(0.2, 3), // a download every five seconds, three in a row
		exportLimitIP: edge.NewLimiter(1, 10),
		uploadLimit:   edge.NewLimiter(0.2, 40),
		exports:       make(chan struct{}, 2), // the read pool has at least four
	}
	s.oauth = newOAuth(d.Config)
	s.cache = newRenderCache(s)
	s.boardRegion = s.newBoardRegion()
	go s.keepTabs(ctx, cmp.Or(d.TabKeepalive, time.Hour))
	return s
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()

	// Queries: every page is a GET (full document) plus a POST to the same
	// URL that opens the tab's render stream.
	s.page(mux, "/{$}", s.galleryPage)
	s.page(mux, "/components/{slug}", s.componentPage)
	s.page(mux, "/playground", s.codePlaygroundPage)
	s.page(mux, "/themes", s.themesPage)
	s.page(mux, "/contribute", s.contentPage("contribute", "contribute"))
	s.page(mux, "/about", s.contentPage("about", "about"))
	s.page(mux, "/showcase", s.showcasePage, s.boardRegion)
	mux.Handle("GET /components", http.RedirectHandler("/", http.StatusMovedPermanently))
	// The easiest way to contribute: a GitHub issue form, turned into a PR by a bot.
	mux.HandleFunc("GET /submit", s.submit)

	// Commands.
	mux.HandleFunc("POST /cmd/browse", s.cmdBrowse)
	mux.HandleFunc("POST /cmd/sort", s.cmdSort)
	mux.HandleFunc("POST /cmd/star/{slug}", s.cmdStar(true))
	mux.HandleFunc("POST /cmd/unstar/{slug}", s.cmdStar(false))
	mux.HandleFunc("POST /cmd/theme/{theme}", s.cmdTheme)
	mux.HandleFunc("POST /cmd/flight", s.cmdFlight) // the Showcase's commands demo
	mux.HandleFunc("POST /cmd/theme-style/{style}", s.cmdThemeStyle)
	mux.HandleFunc("POST /cmd/snippet", s.cmdSnippet)
	mux.HandleFunc("POST /cmd/install-tab", s.cmdInstallTab)
	mux.HandleFunc("POST /cmd/paint", s.cmdPaint)

	// Auth.
	mux.HandleFunc("GET /auth/login", s.login)
	mux.HandleFunc("GET /auth/github/callback", s.githubCallback)
	mux.HandleFunc("POST /auth/logout", s.logout)

	// Assets.
	mux.Handle("GET /static/", s.assets.serveStatic())
	mux.HandleFunc("GET /art/{name}", s.assets.serveArt)
	mux.HandleFunc("GET /c/{path...}", s.serveC)
	mux.HandleFunc("GET /theme/auto.css", s.assets.serveAutoTheme)
	mux.HandleFunc("GET /bundle/{name}", s.assets.serveBundle)
	mux.HandleFunc("GET /robots.txt", s.robots)
	mux.HandleFunc("GET /sitemap.xml", s.sitemap)
	mux.HandleFunc("GET /og.png", servePNG(socialPNG))
	mux.HandleFunc("GET /apple-touch-icon.png", servePNG(iconPNG))
	mux.HandleFunc("GET /favicon.ico", servePNG(faviconPNG)) // browsers and crawlers ask; PNG content is fine
	// Code playground runner (sandboxed iframe page).
	mux.HandleFunc("GET /playground/run", s.playgroundRun)
	mux.HandleFunc("GET /playground/snippet/{id}", s.snippetJSON)
	mux.HandleFunc("POST /playground/size", s.playgroundSize)
	mux.HandleFunc("POST /playground/check", s.playgroundCheck)
	mux.HandleFunc("POST /playground/transpile", s.playgroundTranspile)
	mux.HandleFunc("GET /playground/preview/{commit}/{slug}/{file...}", s.servePreviewFile)

	// Demo data: a read-only signal stream for the live examples.
	mux.HandleFunc("GET /demo/telemetry", s.demoTelemetry)
	mux.HandleFunc("GET /demo/data/children", s.demoChildren) // the example dataset (demo_data.go)
	mux.HandleFunc("GET /demo/data/search", s.demoSearch)
	mux.HandleFunc("GET /demo/data/list", s.demoList)
	mux.HandleFunc("GET /demo/data/rows", s.demoRows)
	mux.HandleFunc("GET /demo/data/rows/export", s.demoRowsExport)
	mux.HandleFunc("OPTIONS /demo/upload", s.demoUploadOptions)
	mux.HandleFunc("OPTIONS /demo/upload/{id}", s.demoUploadOptions)
	mux.HandleFunc("POST /demo/upload", s.demoUploadCreate) // the upload demo, which keeps nothing (demo_upload.go)
	for _, m := range []string{"HEAD", "PATCH", "DELETE"} {
		mux.HandleFunc(m+" /demo/upload/{id}", s.demoUploadPart)
	}
	mux.HandleFunc("GET /demo/arrange/{kind}", s.demoArrange) // drag-and-drop demos (demo_arrange.go)
	mux.HandleFunc("OPTIONS /demo/", demoPreflight)

	mux.Handle("GET /healthz", edge.Health(s.cfg.Version))

	if s.cfg.Dev {
		s.devRoutes(mux)
	}
	mux.HandleFunc("/", s.notFound)

	var h http.Handler = mux
	h = s.sameOrigin(h)
	h = s.sessions.Handler(h)
	h = edge.SecurityHeaders{Policy: s.csp, HSTS: s.secure}.Handler(h)
	h = edge.Compress(h)
	h = edge.Recover(s.log, h) // around Compress: a panic drops the held body
	h = s.logRequests(h)
	return h
}
