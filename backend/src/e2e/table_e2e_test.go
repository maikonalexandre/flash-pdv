package e2e_test

import (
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

func TestTable_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewTableRepository(db)
	svc := service.NewTableService(repo)
	operatorHandler := handler.NewTableHandler(svc)

	r := chi.NewRouter()
	r.Post("/api/table", operatorHandler.Create)
	r.Delete("/api/table/{id}", operatorHandler.Delete)

	t.Run("should create a table successfully", func(t *testing.T) {
		input := dto.CreateTableInput{
			Number: 1,
		}

		res := executeRequest(r, http.MethodPost, "/api/table", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("number = ?", input.Number).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when number is missing", func(t *testing.T) {
		input := dto.CreateTableInput{}

		res := executeRequest(r, http.MethodPost, "/api/table", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when already exists a table with the same number", func(t *testing.T) {
		input := &model.Table{Number: 2}
		db.Create(input)

		res := executeRequest(r, http.MethodPost, "/api/table", input)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should delete a table successfully", func(t *testing.T) {
		input := &model.Table{Number: 3}

		db.Create(input)
		url := fmt.Sprintf("/api/table/%s", input.ID)

		res := executeRequest(r, http.MethodDelete, url, input)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should fail when delete a table with non-existent uuid", func(t *testing.T) {
		input := &model.Table{
			Number: 5,
		}

		db.Create(input)
		fakeUUID := "00000000-0000-0000-0000-000000000000"
		url := fmt.Sprintf("/api/table/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when delete a table with invalid uuid", func(t *testing.T) {
		fakeUUID := "invalid-uuid-format"
		url := fmt.Sprintf("/api/table/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})
}
