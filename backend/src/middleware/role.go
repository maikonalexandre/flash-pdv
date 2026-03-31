package middleware

import (
	"flash-pdv/src/utils"
	"net/http"
	"slices"
)

func CheckRole(allowedRoles ...string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			claims, ok := r.Context().Value("user_claims").(*utils.Claims)
			if !ok {
				http.Error(w, "error validating permissions", http.StatusForbidden)
				return
			}

			if !slices.Contains(allowedRoles, claims.Role) {
				http.Error(w, "access denied: insufficient level", http.StatusForbidden)
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
