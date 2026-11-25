package middleware

import (
	"bytes"
	"encoding/json"
	"net/http"
	"strings"

	"backend/pkg/crypto"
)

type encryptedResponseEnvelope struct {
	Encrypted bool   `json:"encrypted"`
	IV        string `json:"iv"`
	Cipher    string `json:"cipher"`
}

type jsonCaptureWriter struct {
	http.ResponseWriter
	statusCode int
	buf        bytes.Buffer
}

func (w *jsonCaptureWriter) WriteHeader(code int) {
	w.statusCode = code
}

func (w *jsonCaptureWriter) Write(b []byte) (int, error) {
	return w.buf.Write(b)
}

// ResponseEncryptionMiddleware mengenkripsi seluruh response body JSON dengan AES-256-GCM
// dalam format {"encrypted":true,"iv":"...","cipher":"..."} jika key 32-byte dikonfigurasi.
func ResponseEncryptionMiddleware(key []byte) func(http.Handler) http.Handler {
	if len(key) != 32 {
		return func(next http.Handler) http.Handler {
			return next
		}
	}

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cw := &jsonCaptureWriter{
				ResponseWriter: w,
				statusCode:     http.StatusOK,
			}

			next.ServeHTTP(cw, r)

			body := cw.buf.Bytes()
			ct := strings.ToLower(w.Header().Get("Content-Type"))
			if len(body) == 0 || !strings.Contains(ct, "application/json") {
				if cw.statusCode != http.StatusOK {
					w.WriteHeader(cw.statusCode)
				}
				if len(body) > 0 {
					_, _ = w.Write(body)
				}
				return
			}

			ivB64, cipherB64, err := crypto.EncryptAESGCM(key, body)
			if err != nil {
				w.Header().Del("Content-Length")
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusInternalServerError)
				_, _ = w.Write([]byte(`{"status":"error","message":"Gagal mengenkripsi response server."}`))
				return
			}

			wrapped, err := json.Marshal(encryptedResponseEnvelope{
				Encrypted: true,
				IV:        ivB64,
				Cipher:    cipherB64,
			})
			if err != nil {
				w.Header().Del("Content-Length")
				w.WriteHeader(http.StatusInternalServerError)
				return
			}

			w.Header().Del("Content-Length")
			w.Header().Set("Content-Type", "application/json")
			w.Header().Set("Cache-Control", "no-store")
			w.WriteHeader(cw.statusCode)
			_, _ = w.Write(wrapped)
		})
	}
}
