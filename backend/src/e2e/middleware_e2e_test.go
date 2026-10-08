package e2e_test

import (
	"bytes"
	"encoding/json"
	"flash-pdv/src/dto"
	"flash-pdv/src/handler"
	auth "flash-pdv/src/middleware"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"flash-pdv/src/service"
	"flash-pdv/src/utils"
	"net/http"
	"net/http/httptest"
	"time"

	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func TestMiddleware_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	t.Setenv("JWT_SECRET_KEY", "test-secret")

	repo := repository.NewTableRepository(db)
	svc := service.NewTableService(repo, repository.NewOrderRepository(db))
	tableHandler := handler.NewTableHandler(svc)

	r := chi.NewRouter()
	r.Route("/api", func(r chi.Router) {
		r.Group(func(r chi.Router) {
			r.Use(auth.AuthMiddleware)

			r.With(auth.CheckRole("ADMIN")).Route("/", func(r chi.Router) {
				r.Post("/table", tableHandler.Create)
			})

			r.Get("/table", tableHandler.FindAll)
		})
	})

	adminToken, err := utils.GenerateToken(uuid.New(), "ADMIN")
	assert.NoError(t, err)

	defaultToken, err := utils.GenerateToken(uuid.New(), "PADRAO")
	assert.NoError(t, err)

	t.Run("should fail when authorization header is missing", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/table", nil)
		assert.Equal(t, http.StatusUnauthorized, res.Code)
	})

	t.Run("should fail when token is malformed", func(t *testing.T) {
		res := executeRequestWithToken(r, http.MethodGet, "/api/table", nil, "invalid-token")
		assert.Equal(t, http.StatusUnauthorized, res.Code)
	})

	t.Run("should fail when token is signed with another key", func(t *testing.T) {
		token := signToken(t, "another-secret", "ADMIN", time.Now().Add(time.Hour))

		res := executeRequestWithToken(r, http.MethodGet, "/api/table", nil, token)
		assert.Equal(t, http.StatusUnauthorized, res.Code)
	})

	t.Run("should fail when token is expired", func(t *testing.T) {
		token := signToken(t, "test-secret", "ADMIN", time.Now().Add(-time.Hour))

		res := executeRequestWithToken(r, http.MethodGet, "/api/table", nil, token)
		assert.Equal(t, http.StatusUnauthorized, res.Code)
	})

	t.Run("should allow a valid token to access an authenticated route", func(t *testing.T) {
		res := executeRequestWithToken(r, http.MethodGet, "/api/table", nil, defaultToken)
		assert.Equal(t, http.StatusOK, res.Code)
	})

	t.Run("should deny a non-admin operator on an admin route", func(t *testing.T) {
		input := dto.CreateTableInput{Number: 91}

		res := executeRequestWithToken(r, http.MethodPost, "/api/table", input, defaultToken)
		assert.Equal(t, http.StatusForbidden, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("number = ?", input.Number).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should allow an admin operator on an admin route", func(t *testing.T) {
		input := dto.CreateTableInput{Number: 92}

		res := executeRequestWithToken(r, http.MethodPost, "/api/table", input, adminToken)
		assert.Equal(t, http.StatusCreated, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("number = ?", input.Number).Count(&count)
		assert.Equal(t, int64(1), count)
	})
}

func signToken(t *testing.T, key string, role string, expiresAt time.Time) string {
	t.Helper()

	claims := &utils.Claims{
		OperatorID: uuid.New(),
		Role:       role,
		RegisteredClaims: jwt.RegisteredClaims{
			ExpiresAt: jwt.NewNumericDate(expiresAt),
		},
	}

	token, err := jwt.NewWithClaims(jwt.SigningMethodHS256, claims).SignedString([]byte(key))
	if err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return token
}

func executeRequestWithToken(handler http.Handler, method, path string, body any, token string) *httptest.ResponseRecorder {
	var buf bytes.Buffer
	if body != nil {
		json.NewEncoder(&buf).Encode(body)
	}

	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+token)

	rr := httptest.NewRecorder()
	handler.ServeHTTP(rr, req)
	return rr
}
