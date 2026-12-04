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

func TestOptionCategory_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewOptionCategoryRepository(db)
	svc := service.NewOptionCategoryService(repo)
	optionCategoryHandler := handler.NewOptionCategoryHandler(svc)

	r := chi.NewRouter()
	r.Post("/api/option-category", optionCategoryHandler.Create)
	r.Delete("/api/option-category/{id}", optionCategoryHandler.Delete)
	r.Get("/api/option-categories", optionCategoryHandler.FindAll)

	t.Run("should create an option category successfully", func(t *testing.T) {
		body := dto.CreateOptionCategoryInput{Name: "Bordas", Description: "Bordas recheadas"}

		res := executeRequest(r, http.MethodPost, "/api/option-category", body)
		assert.Equal(t, http.StatusCreated, res.Code)
	})

	t.Run("should fail to create an option category with missing name", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/option-category", dto.CreateOptionCategoryInput{})
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create an option category with existing name", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/option-category", dto.CreateOptionCategoryInput{Name: "Bordas"})
		assert.Equal(t, http.StatusConflict, res.Code)
	})

	t.Run("should list option categories apart from product categories", func(t *testing.T) {
		db.Create(&model.Category{Name: "Pizzas"})

		res := executeRequest(r, http.MethodGet, "/api/option-categories", nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.OptionCategoryOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 1)
		assert.Equal(t, "Bordas", body.Data[0].Name)
	})

	t.Run("should delete an option category without options", func(t *testing.T) {
		category := seedOptionCategory(t, db, "Molhos")

		res := executeRequest(r, http.MethodDelete, fmt.Sprintf("/api/option-category/%s", category.ID), nil)
		assert.Equal(t, http.StatusNoContent, res.Code)
	})

	t.Run("should fail to delete an option category that has options", func(t *testing.T) {
		category := seedOptionCategory(t, db, "Adicionais")
		seedOption(t, db, category.ID, "Bacon", 300)

		res := executeRequest(r, http.MethodDelete, fmt.Sprintf("/api/option-category/%s", category.ID), nil)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.OptionCategory{}).Where("id = ?", category.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail to delete a non-existent option category", func(t *testing.T) {
		res := executeRequest(r, http.MethodDelete, "/api/option-category/00000000-0000-0000-0000-000000000000", nil)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to delete an option category with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodDelete, "/api/option-category/invalid-uuid", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})
}
