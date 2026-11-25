package response

import (
	"encoding/json"
	"net/http"
)

// JSON menulis payload sebagai respons JSON dengan status code tertentu.
func JSON(w http.ResponseWriter, statusCode int, payload interface{}) {
	w.Header().Set("Content-Type", "application/json")
	if statusCode > 0 && statusCode != http.StatusOK {
		w.WriteHeader(statusCode)
	}
	_ = json.NewEncoder(w).Encode(payload)
}

// Error menulis respons JSON error standar {"status":"error","message":...}.
func Error(w http.ResponseWriter, statusCode int, msg string) {
	JSON(w, statusCode, map[string]string{
		"status":  "error",
		"message": msg,
	})
}
