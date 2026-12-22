package web_test

import (
	"bytes"
	"net/http"
	"strings"
	"testing"
)

// The demo speaks tus from any origin: a preflight, a file in two requests,
// a wrong offset, a file too large, a chunk too large, and the end of it.
func TestDemoUpload(t *testing.T) {
	ts, c := newServer(t)
	do := func(method, url string, body []byte, headers ...string) *http.Response {
		t.Helper()
		req, _ := http.NewRequest(method, url, bytes.NewReader(body))
		req.Header.Set("Origin", "null")
		req.Header.Set("Sec-Fetch-Site", "cross-site")
		for i := 0; i < len(headers); i += 2 {
			req.Header.Set(headers[i], headers[i+1])
		}
		res, err := c.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		if o := res.Header.Get("Access-Control-Allow-Origin"); o != "*" {
			t.Errorf("%s %s: Access-Control-Allow-Origin %q", method, url, o)
		}
		return res
	}
	status := func(what string, res *http.Response, want int) {
		t.Helper()
		if res.StatusCode != want {
			t.Errorf("%s = %d, want %d", what, res.StatusCode, want)
		}
	}
	res := do("OPTIONS", ts.URL+"/demo/upload/x", nil, "Access-Control-Request-Method", "PATCH")
	if status("preflight", res, 204); !strings.Contains(res.Header.Get("Access-Control-Allow-Methods"), "PATCH") {
		t.Errorf("preflight allows %q", res.Header.Get("Access-Control-Allow-Methods"))
	}
	status("no length", do("POST", ts.URL+"/demo/upload", nil), 400)
	status("too large a file", do("POST", ts.URL+"/demo/upload", nil, "Upload-Length", "16000001"), 413)

	res = do("POST", ts.URL+"/demo/upload", nil, "Upload-Length", "600000")
	status("create", res, 201)
	up := ts.URL + res.Header.Get("Location")
	patch := func(offset string, n int) *http.Response {
		return do("PATCH", up, make([]byte, n), "Content-Type", "application/offset+octet-stream", "Upload-Offset", offset)
	}
	status("first part", patch("0", 300000), 204)
	status("a wrong offset", patch("0", 10), 409)
	if o := do("HEAD", up, nil).Header.Get("Upload-Offset"); o != "300000" {
		t.Errorf("offset %q, want 300000", o)
	}
	if o := patch("300000", 300000).Header.Get("Upload-Offset"); o != "600000" {
		t.Errorf("offset %q at the end, want 600000", o)
	}
	status("delete", do("DELETE", up, nil), 204)
	status("after it", do("HEAD", up, nil), 404)

	res = do("POST", ts.URL+"/demo/upload", nil, "Upload-Length", "2000000")
	up = ts.URL + res.Header.Get("Location")
	status("too large a chunk", patch("0", 600000), 413)
}
