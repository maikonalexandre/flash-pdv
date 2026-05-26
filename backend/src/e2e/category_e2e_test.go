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

func TestCategory_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewCategoryRepository(db)
	svc := service.NewCategoryService(repo)

	categoryHandler := handler.NewCategoryHandler(svc)

	r := chi.NewRouter()
	r.Post("/api/category", categoryHandler.Create)
	r.Delete("/api/category/{id}", categoryHandler.Delete)
	r.Get("/api/category", categoryHandler.FindAll)

	t.Run("should create a category successfully", func(t *testing.T) {
		body := dto.CreateCategoryInput{
			Name:        "Drinks",
			Description: "Drinks servings",
		}

		res := executeRequest(r, http.MethodPost, "/api/category", body)
		assert.Equal(t, http.StatusCreated, res.Code)
	})

	t.Run("should fail to create a category with missing name", func(t *testing.T) {
		body := dto.CreateCategoryInput{
			Description: "Drinks servings",
		}

		res := executeRequest(r, http.MethodPost, "/api/category", body)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create a category with existing name", func(t *testing.T) {
		input := &model.Category{Name: "Food", Description: "Food servings"}
		db.Create(input)

		res := executeRequest(r, http.MethodPost, "/api/category", input)
		assert.Equal(t, http.StatusConflict, res.Code)
	})

	t.Run("should list all categories", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/category", nil)
		assert.Equal(t, http.StatusOK, res.Code)
		assert.Contains(t, res.Header().Get("Content-Type"), "application/json")

		var response struct {
			Success bool              `json:"success"`
			Data    []dto.TableOutput `json:"data"`
			Message string            `json:"message"`
		}

		err := json.Unmarshal(res.Body.Bytes(), &response)

		assert.NoError(t, err)
		assert.True(t, response.Success)
		assert.NotNil(t, response.Data)
	})

	t.Run("should delete a category successfully", func(t *testing.T) {
		input := &model.Category{Name: "category-to-delete"}
		db.Create(input)

		url := fmt.Sprintf("/api/category/%s", input.ID)

		res := executeRequest(r, http.MethodDelete, url, input)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var count int64
		db.Model(&model.Category{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should fail when delete a category with non-existent uuid", func(t *testing.T) {
		input := &model.Category{Name: "non-existent-uuid-category"}
		db.Create(input)

		fakeUUID := "00000000-0000-0000-0000-000000000000"
		url := fmt.Sprintf("/api/category/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		var count int64
		db.Model(&model.Category{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when delete a category with invalid uuid", func(t *testing.T) {
		fakeUUID := "invalid-uuid-format"
		url := fmt.Sprintf("/api/category/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})
}
