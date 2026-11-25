package middleware

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"net/http"
	"strings"
	"sync"
	"time"

	"backend/model"
	"backend/pkg/crypto"
	"backend/pkg/token"
)

type contextKey string

const (
	SessionCookieName     = "Management Inventory_session"
	UserContextKey        = contextKey("user_claims")
	RawTokenContextKey    = contextKey("raw_token")
	SessionUserContextKey = contextKey("session_user_data")
)

// TokenRevocationStore menyimpan daftar token/JTI yang sudah dicabut (logout) sampai exp-nya berakhir
type TokenRevocationStore struct {
	mu      sync.RWMutex
	revoked map[string]int64
}

func NewTokenRevocationStore() *TokenRevocationStore {
	s := &TokenRevocationStore{
		revoked: make(map[string]int64),
	}
	go func() {
		ticker := time.NewTicker(5 * time.Minute)
		defer ticker.Stop()
		for range ticker.C {
			now := time.Now().Unix()
			s.mu.Lock()
			for k, exp := range s.revoked {
				if exp > 0 && now > exp {
					delete(s.revoked, k)
				}
			}
			s.mu.Unlock()
		}
	}()
	return s
}

func tokenHashKey(rawToken string) string {
	sum := sha256.Sum256([]byte(rawToken))
	return "tok:" + hex.EncodeToString(sum[:])
}

func (s *TokenRevocationStore) Revoke(claims *token.Claims, rawToken string) {
	if s == nil {
		return
	}
	var exp int64
	if claims != nil && claims.ExpiresAt > 0 {
		exp = claims.ExpiresAt
	} else {
		exp = time.Now().Add(24 * time.Hour).Unix()
	}

	s.mu.Lock()
	defer s.mu.Unlock()
	if claims != nil && claims.JTI != "" {
		s.revoked["jti:"+claims.JTI] = exp
	}
	if rawToken != "" {
		s.revoked[tokenHashKey(rawToken)] = exp
	}
}

func (s *TokenRevocationStore) IsRevoked(claims *token.Claims, rawToken string) bool {
	if s == nil {
		return false
	}
	now := time.Now().Unix()
	s.mu.RLock()
	defer s.mu.RUnlock()
	if claims != nil && claims.JTI != "" {
		if exp, ok := s.revoked["jti:"+claims.JTI]; ok && (exp == 0 || now <= exp) {
			return true
		}
	}
	if rawToken != "" {
		if exp, ok := s.revoked[tokenHashKey(rawToken)]; ok && (exp == 0 || now <= exp) {
			return true
		}
	}
	return false
}

// AuthMiddleware memvalidasi token JWT dari header Authorization atau HttpOnly encrypted session cookie
func AuthMiddleware(secret string, revStore *TokenRevocationStore, cookieKeys ...[]byte) func(http.Handler) http.Handler {
	var cookieKey []byte
	if len(cookieKeys) > 0 && len(cookieKeys[0]) == 32 {
		cookieKey = cookieKeys[0]
	}

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			var tokenStr string
			var sessionData *model.UserData

			authHeader := strings.TrimSpace(r.Header.Get("Authorization"))
			if authHeader != "" {
				tokenStr = strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
			} else if len(cookieKey) == 32 {
				if cookie, err := r.Cookie(SessionCookieName); err == nil && strings.TrimSpace(cookie.Value) != "" {
					var payload model.SessionCookiePayload
					if err := crypto.DecryptCookieValue(cookieKey, cookie.Value, &payload); err == nil {
						tokenStr = strings.TrimSpace(payload.Token)
						dataCopy := payload.Data
						sessionData = &dataCopy
					}
				}
			}

			if tokenStr == "" {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusUnauthorized)
				w.Write([]byte(`{"status":"error","message":"Token otentikasi tidak ditemukan. Silakan login terlebih dahulu."}`))
				return
			}

			claims, err := token.ValidateToken(secret, tokenStr)
			if err != nil || revStore.IsRevoked(claims, tokenStr) {
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusUnauthorized)
				w.Write([]byte(`{"status":"error","message":"Token tidak valid atau telah kadaluwarsa."}`))
				return
			}

			// Simpan claims, raw token, & data user dari cookie (jika ada) ke request context
			ctx := context.WithValue(r.Context(), UserContextKey, claims)
			ctx = context.WithValue(ctx, RawTokenContextKey, tokenStr)
			if sessionData != nil && sessionData.NomorID != "" {
				ctx = context.WithValue(ctx, SessionUserContextKey, sessionData)
			}
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}

// GetClaimsFromContext mengekstrak token.Claims dari context
func GetClaimsFromContext(ctx context.Context) *token.Claims {
	if val := ctx.Value(UserContextKey); val != nil {
		if claims, ok := val.(*token.Claims); ok {
			return claims
		}
	}
	return nil
}

// GetRawTokenFromContext mengekstrak raw Bearer token dari context
func GetRawTokenFromContext(ctx context.Context) string {
	if val := ctx.Value(RawTokenContextKey); val != nil {
		if tok, ok := val.(string); ok {
			return tok
		}
	}
	return ""
}

// GetUserFromContext mengekstrak data user dari context
func GetUserFromContext(ctx context.Context) *model.User {
	if claims := GetClaimsFromContext(ctx); claims != nil {
		return &model.User{
			NomorID:        claims.NomorID,
			Nama:           claims.Nama,
			KodeDepartemen: claims.Departemen,
		}
	}
	return nil
}

// GetSessionUserDataFromContext mengambil profil user dari cookie terenkripsi (atau fallback dari JWT claims)
func GetSessionUserDataFromContext(ctx context.Context) *model.UserData {
	if val := ctx.Value(SessionUserContextKey); val != nil {
		if data, ok := val.(*model.UserData); ok && data != nil {
			return data
		}
	}
	if claims := GetClaimsFromContext(ctx); claims != nil {
		return &model.UserData{
			NomorID:        claims.NomorID,
			Nama:           claims.Nama,
			KodeDepartemen: claims.Departemen,
		}
	}
	return nil
}
