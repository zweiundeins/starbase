package web

import (
	"testing"

	"github.com/zweiundeins/lith/edge"
	"starbase/components"
	"starbase/internal/catalog"
)

// Over budget, pages quietly load the autoloader instead of the bundle.
func TestBundleFitsBudget(t *testing.T) {
	cat, err := catalog.Load(components.FS)
	if err != nil {
		t.Fatal(err)
	}
	b, err := cat.Bundle()
	if err != nil {
		t.Fatal(err)
	}
	br, _ := edge.Precompress(b)
	if len(br) > bundleBudget {
		t.Fatalf("the bundle is %d bytes brotli, over its budget of %d", len(br), bundleBudget)
	}
	t.Logf("bundle: %d bytes brotli, %d left", len(br), bundleBudget-len(br))
}
