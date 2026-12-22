package web

import (
	"crypto/rand"
	"io"
	"net/http"
	"strconv"
	"sync"
	"time"

	"github.com/zweiundeins/lith/edge"
)

// The upload demo speaks tus 1.0 (https://tus.io/protocols/resumable-upload,
// with the creation and termination extensions) and keeps nothing: it counts
// the bytes it receives and throws them away. An upload is its size and
// offset, in memory; after a restart the client gets 404 and starts again.
const (
	demoUploadMax   = 16_000_000       // bytes per file
	demoUploadChunk = 512 << 10        // bytes per request (sameOrigin caps the body)
	demoUploadTTL   = 15 * time.Minute // since its last request
	demoUploads     = 2000             // under way at once, for all visitors
)

type demoUpload struct {
	mu     sync.Mutex // held while a request writes
	size   int64
	offset int64
	at     time.Time // guarded by uploadStore.mu
}

type uploadStore struct {
	mu sync.Mutex
	m  map[string]*demoUpload
}

func (u *uploadStore) create(size int64, now time.Time) (string, bool) {
	u.mu.Lock()
	defer u.mu.Unlock()
	if len(u.m) >= demoUploads {
		for id, up := range u.m {
			if now.Sub(up.at) > demoUploadTTL {
				delete(u.m, id)
			}
		}
		if len(u.m) >= demoUploads {
			return "", false
		}
	}
	if u.m == nil {
		u.m = map[string]*demoUpload{}
	}
	id := rand.Text()
	u.m[id] = &demoUpload{size: size, at: now}
	return id, true
}

func (u *uploadStore) get(id string, now time.Time) *demoUpload {
	u.mu.Lock()
	defer u.mu.Unlock()
	up := u.m[id]
	if up != nil {
		up.at = now
	}
	return up
}

func (u *uploadStore) remove(id string) {
	u.mu.Lock()
	defer u.mu.Unlock()
	delete(u.m, id)
}

// demoUploadHeaders lets any page use the demo, the playground's sandbox among them.
func demoUploadHeaders(h http.Header) {
	h.Set("Tus-Resumable", "1.0.0")
	h.Set("Access-Control-Allow-Origin", "*")
	h.Set("Access-Control-Expose-Headers", "Location, Upload-Offset, Upload-Length, Tus-Resumable")
}

// demoUploadOptions answers a CORS preflight and tus' question for what the server can do.
func (s *Server) demoUploadOptions(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	demoUploadHeaders(h)
	h.Set("Tus-Version", "1.0.0")
	h.Set("Tus-Extension", "creation,termination")
	h.Set("Tus-Max-Size", strconv.Itoa(demoUploadMax))
	h.Set("Access-Control-Allow-Methods", "POST, HEAD, PATCH, DELETE")
	h.Set("Access-Control-Allow-Headers", "Content-Type, Tus-Resumable, Upload-Length, Upload-Metadata, Upload-Offset")
	h.Set("Access-Control-Max-Age", "86400")
	w.WriteHeader(http.StatusNoContent)
}

// demoUploadCreate answers a tus creation request with the new upload's URL.
func (s *Server) demoUploadCreate(w http.ResponseWriter, r *http.Request) {
	demoUploadHeaders(w.Header())
	size, err := strconv.ParseInt(r.Header.Get("Upload-Length"), 10, 64)
	if err != nil || size < 0 {
		http.Error(w, "Upload-Length must be the file's size", http.StatusBadRequest)
		return
	}
	if size > demoUploadMax {
		w.WriteHeader(http.StatusRequestEntityTooLarge)
		return
	}
	now := time.Now()
	if !s.uploadLimit.Allow(edge.ClientKey(r), 1, now) {
		w.WriteHeader(http.StatusTooManyRequests)
		return
	}
	id, ok := s.uploads.create(size, now)
	if !ok {
		w.WriteHeader(http.StatusServiceUnavailable)
		return
	}
	w.Header().Set("Location", "/demo/upload/"+id)
	w.WriteHeader(http.StatusCreated)
}

// demoUploadPart is an existing upload: HEAD asks for the offset, PATCH
// continues from it, DELETE gives the upload up.
func (s *Server) demoUploadPart(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	demoUploadHeaders(h)
	h.Set("Cache-Control", "no-store")
	id := r.PathValue("id")
	up := s.uploads.get(id, time.Now())
	if up == nil {
		w.WriteHeader(http.StatusNotFound)
		return
	}
	// A dropped connection's request may still be reading: 423 has the client ask again.
	if !up.mu.TryLock() {
		w.WriteHeader(http.StatusLocked)
		return
	}
	defer up.mu.Unlock()
	switch r.Method {
	case http.MethodHead:
		h.Set("Upload-Offset", strconv.FormatInt(up.offset, 10))
		h.Set("Upload-Length", strconv.FormatInt(up.size, 10))
		w.WriteHeader(http.StatusOK)
	case http.MethodDelete:
		s.uploads.remove(id)
		w.WriteHeader(http.StatusNoContent)
	case http.MethodPatch:
		if r.Header.Get("Content-Type") != "application/offset+octet-stream" {
			w.WriteHeader(http.StatusUnsupportedMediaType)
			return
		}
		if r.Header.Get("Upload-Offset") != strconv.FormatInt(up.offset, 10) {
			w.WriteHeader(http.StatusConflict)
			return
		}
		// What arrived counts even when the connection drops halfway.
		n, err := io.Copy(io.Discard, io.LimitReader(r.Body, up.size-up.offset))
		up.offset += n
		if err != nil {
			status := http.StatusBadRequest
			if edge.TooLarge(err) {
				status = http.StatusRequestEntityTooLarge
			}
			w.WriteHeader(status)
			return
		}
		h.Set("Upload-Offset", strconv.FormatInt(up.offset, 10))
		w.WriteHeader(http.StatusNoContent)
	}
}
