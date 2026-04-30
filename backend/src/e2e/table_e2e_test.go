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
	svc := service.NewTableService(repo)

	orderService := service.NewOrderService(repository.NewOrderRepository(db))
	tableHandler := handler.NewTableHandler(svc, orderService)

	r := chi.NewRouter()
	r.Post("/api/table", tableHandler.Create)
	r.Delete("/api/table/{id}", tableHandler.Delete)
	r.Get("/api/table", tableHandler.FindAll)
	r.Get("/api/table/{number}/order/active", tableHandler.FindActiveOrder)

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

	t.Run("should return a active order with table's number", func(t *testing.T) {
		input := &model.Operator{
			Name:  "name_table_1",
			Login: "login_table1",
			Pin:   "0000",
			Role:  "ADMIN",
		}

		if result := db.Debug().Create(input); result.Error != nil {
			t.Fatalf("failed to create operator: %v", result.Error)
		}

		tableNumber := uint(125)

		order := &model.Order{
			TableNumber: &tableNumber,
			Type:        "MESA",
			Priority:    "NORMAL",
			Status:      "ABERTO",
			OperatorID:  &input.ID,
		}

		if result := db.Debug().Create(order); result.Error != nil {
			t.Fatalf("failed to create order: %v", result.Error)
		}

		url := fmt.Sprintf("/api/table/%d/order/active", tableNumber)

		res := executeRequest(r, http.MethodGet, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var response struct {
			Success bool            `json:"success"`
			Data    dto.OrderOutput `json:"data"`
			Message string          `json:"message"`
		}

		err := json.Unmarshal(res.Body.Bytes(), &response)

		assert.NoError(t, err)
		assert.True(t, response.Success)
		assert.Equal(t, response.Data.TableNumber, tableNumber)
		assert.Equal(t, response.Data.ID, order.ID)
	})
}
