package web

import (
	"testing"
	"time"
)

func TestUploadStoreForgetsOldUploads(t *testing.T) {
	var u uploadStore
	now := time.Now()
	for range demoUploads {
		if _, ok := u.create(1, now); !ok {
			t.Fatal("refused below the cap")
		}
	}
	if _, ok := u.create(1, now); ok {
		t.Error("took one more than the cap")
	}
	id, ok := u.create(1, now.Add(demoUploadTTL+time.Second))
	if !ok || len(u.m) != 1 || u.get(id, now) == nil {
		t.Errorf("after the TTL: ok %v, %d uploads", ok, len(u.m))
	}
}
