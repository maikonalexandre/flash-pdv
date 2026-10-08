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

func TestTable_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewTableRepository(db)
	svc := service.NewTableService(repo, repository.NewOrderRepository(db))

	tableHandler := handler.NewTableHandler(svc)

	r := chi.NewRouter()
	r.Post("/api/table", tableHandler.Create)
	r.Post("/api/table/batch", tableHandler.CreateBatch)
	r.Delete("/api/table/{id}", tableHandler.Delete)
	r.Get("/api/table", tableHandler.FindAll)
	r.Get("/api/table/{number}", tableHandler.GetTableByNumber)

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

	t.Run("should create a batch of tables successfully", func(t *testing.T) {
		input := dto.CreateTablesBatchInput{
			Numbers: []uint{100, 101, 102},
		}

		res := executeRequest(r, http.MethodPost, "/api/table/batch", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("number IN ?", input.Numbers).Count(&count)
		assert.Equal(t, int64(3), count)
	})

	t.Run("should fail batch creation when numbers is empty", func(t *testing.T) {
		input := dto.CreateTablesBatchInput{}

		res := executeRequest(r, http.MethodPost, "/api/table/batch", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail the whole batch when a number already exists", func(t *testing.T) {
		existing := &model.Table{Number: 200}
		db.Create(existing)

		input := dto.CreateTablesBatchInput{
			Numbers: []uint{200, 201, 202},
		}

		res := executeRequest(r, http.MethodPost, "/api/table/batch", input)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("number IN ?", []uint{201, 202}).Count(&count)
		assert.Equal(t, int64(0), count)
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

	t.Run("should fail when delete a table with an active order", func(t *testing.T) {
		table := &model.Table{Number: 40}
		assert.NoError(t, db.Create(table).Error)

		operator := seedOperator(t, db, "table_active")
		number := table.Number
		order := &model.Order{
			Type:        "MESA",
			Status:      "EM_PREPARO",
			TableNumber: &number,
			OperatorID:  &operator.ID,
		}
		assert.NoError(t, db.Create(order).Error)

		url := fmt.Sprintf("/api/table/%s", table.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Table{}).Where("id = ?", table.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should delete a table whose orders are all closed", func(t *testing.T) {
		table := &model.Table{Number: 41}
		assert.NoError(t, db.Create(table).Error)

		operator := seedOperator(t, db, "table_closed")
		number := table.Number
		order := &model.Order{
			Type:        "MESA",
			Status:      "FINALIZADO",
			TableNumber: &number,
			OperatorID:  &operator.ID,
		}
		assert.NoError(t, db.Create(order).Error)

		url := fmt.Sprintf("/api/table/%s", table.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNoContent, res.Code)
	})

	t.Run("should fail when delete a table with invalid uuid", func(t *testing.T) {
		fakeUUID := "invalid-uuid-format"
		url := fmt.Sprintf("/api/table/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should return a list of all tables", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/table", nil)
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

	t.Run("should return a table successfully", func(t *testing.T) {
		input := &model.Table{Number: 10}
		db.Create(input)

		url := fmt.Sprintf("/api/table/%d", input.Number)
		res := executeRequest(r, http.MethodGet, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var response struct {
			Success bool            `json:"success"`
			Data    dto.TableOutput `json:"data"`
			Message string          `json:"message"`
		}

		err := json.Unmarshal(res.Body.Bytes(), &response)

		assert.NoError(t, err)
		assert.True(t, response.Success)
		assert.NotNil(t, response.Data)
	})

	t.Run("should fail returning a non-existing table", func(t *testing.T) {
		input := &model.Table{Number: 10}
		db.Create(input)

		url := fmt.Sprintf("/api/table/%d", 50)
		res := executeRequest(r, http.MethodGet, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)
	})
}
