package e2e_test

import (
	"encoding/json"
	"flash-pdv/src/dto"
	"flash-pdv/src/handler"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"flash-pdv/src/service"
	"fmt"

	"net/http"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/stretchr/testify/assert"
)

func TestOperator_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewOperatorRepository(db)
	svc := service.NewOperatorService(repo)
	operatorHandler := handler.NewOperatorHandler(svc)

	r := chi.NewRouter()
	r.Post("/api/operator", operatorHandler.Create)
	r.Delete("/api/operator/{id}", operatorHandler.Delete)
	r.Get("/api/operator", operatorHandler.FindAll)

	t.Run("should create a new operator successfully", func(t *testing.T) {
		input := dto.CreateOperatorInput{
			Name:  "Jhon doe",
			Login: "jhon",
			Pin:   "0000",
		}

		res := executeRequest(r, http.MethodPost, "/api/operator", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var count int64
		db.Model(&model.Operator{}).Where("login = ?", input.Login).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when pin is missing", func(t *testing.T) {
		input := dto.CreateOperatorInput{
			Name:  "No pin",
			Login: "nopin",
		}

		res := executeRequest(r, http.MethodPost, "/api/operator", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when login is missing", func(t *testing.T) {
		input := dto.CreateOperatorInput{
			Name: "No login",
			Pin:  "0000",
		}

		res := executeRequest(r, http.MethodPost, "/api/operator", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when name is missing", func(t *testing.T) {
		input := dto.CreateOperatorInput{
			Pin:   "0000",
			Login: "noname",
		}

		res := executeRequest(r, http.MethodPost, "/api/operator", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when already exists an operator with the same login", func(t *testing.T) {
		input := &model.Operator{
			Name:  "Duplicated login",
			Login: "duplicated",
			Pin:   "0000",
			Role:  "ADMIN",
		}

		db.Create(input)

		res := executeRequest(r, http.MethodPost, "/api/operator", input)
		assert.Equal(t, http.StatusConflict, res.Code)
	})

	t.Run("should delete a operator successfully", func(t *testing.T) {
		input := &model.Operator{
			Name:  "Should Delete",
			Login: "shoulddelete",
			Pin:   "0000",
			Role:  "ADMIN",
		}

		db.Create(input)
		url := fmt.Sprintf("/api/operator/%s", input.ID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var count int64
		db.Model(&model.Operator{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should fail when delete a operator with non-existent uuid", func(t *testing.T) {
		input := &model.Operator{
			Name:  "Non existent uuid",
			Login: "nonexistentuuid",
			Pin:   "0000",
			Role:  "ADMIN",
		}

		db.Create(input)

		fakeUUID := "00000000-0000-0000-0000-000000000000"
		url := fmt.Sprintf("/api/operator/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		var count int64
		db.Model(&model.Operator{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when delete a operator with invalid uuid", func(t *testing.T) {
		fakeUUID := "invalid-uuid-format"
		url := fmt.Sprintf("/api/operator/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should return a list of all operators", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/operator", nil)
		assert.Equal(t, http.StatusOK, res.Code)
		assert.Contains(t, res.Header().Get("Content-Type"), "application/json")

		var response struct {
			Success bool                 `json:"success"`
			Data    []dto.OperatorOutput `json:"data"`
			Message string               `json:"message"`
		}

		err := json.Unmarshal(res.Body.Bytes(), &response)

		assert.NoError(t, err)
		assert.True(t, response.Success)
		assert.NotNil(t, response.Data)
	})
}
