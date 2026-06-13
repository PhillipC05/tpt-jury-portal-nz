// Package middleware provides HTTP middleware for the jury portal.
package middleware

import (
	"context"
	"encoding/json"
	"log/slog"
	"net/http"

	"github.com/tpt-nz/realme-go"
)

// StaffChecker can determine whether a RealMe subject ID belongs to a court staff member.
type StaffChecker interface {
	IsCourtStaff(ctx context.Context, subjectID string) (bool, error)
}

// RequireCourtStaff returns middleware that rejects requests from non-staff verified users.
func RequireCourtStaff(checker StaffChecker, logger *slog.Logger) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			identity := realme.IdentityFromContext(r.Context())
			if identity == nil {
				respondJSON(w, http.StatusUnauthorized, "unauthorized")
				return
			}

			ok, err := checker.IsCourtStaff(r.Context(), identity.FLT)
			if err != nil {
				logger.ErrorContext(r.Context(), "staff check failed", "error", err)
				respondJSON(w, http.StatusInternalServerError, "authorization check failed")
				return
			}
			if !ok {
				respondJSON(w, http.StatusForbidden, "court staff access required")
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

func respondJSON(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]string{"error": msg})
}
