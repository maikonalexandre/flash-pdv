package e2e_test

import (
	"bytes"
	"context"
	"encoding/json"
	"flash-pdv/src/dto"
	"flash-pdv/src/handler"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"flash-pdv/src/service"
	"flash-pdv/src/utils"
	"fmt"
	"net/http"
	"net/http/httptest"

	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
	"gorm.io/gorm"
)

func TestOrder_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewOrderRepository(db)
	service := service.NewOrderService(repo)
	orderHandler := handler.NewOrderHandler(service)

	r := chi.NewRouter()
	r.Post("/api/order", orderHandler.Create)
	r.Patch("/api/order/{id}/approve", orderHandler.Approve)
	r.Patch("/api/order/{id}/canceled", orderHandler.Canceled)
	r.Patch("/api/order/{id}/completed", orderHandler.Completed)
	r.Patch("/api/order/{id}/delivery", orderHandler.OutForDelivery)
	r.Patch("/api/order/{id}/ready", orderHandler.Ready)
	r.Patch("/api/order/{id}/working", orderHandler.Working)

	// r.Get("/api/order", orderHandler.List)

	operator := &model.Operator{
		Name:  "order_1",
		Login: "order1",
		Pin:   "0000",
		Role:  "ADMIN",
	}

	db.Create(operator)

	t.Run("should create a order successfully", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type:     "BALCAO",
			Priority: "NORMAL",
			Products: []*dto.OrderProductInput{{
				Amount:      1,
				Name:        "Pizza a moda",
				Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
				Price:       3700,
				Categories:  []string{"ALIMENTOS"},
				Modifiers: []*dto.OrderProductModifiers{{
					Name: "Bordas",
					Options: []*dto.OrderModifiersOptions{{
						Name:  "Cheddar",
						Price: 400,
					},
					},
				},
				},
			},
			},
		}

		ctx := context.WithValue(context.Background(), "user_claims", &utils.Claims{
			OperatorID: operator.ID,
		})

		body, _ := json.Marshal(input)
		req, _ := http.NewRequestWithContext(ctx, http.MethodPost, "/api/order", bytes.NewBuffer(body))

		w := httptest.NewRecorder()
		r.ServeHTTP(w, req)

		assert.Equal(t, http.StatusCreated, w.Code)

		var count int64
		db.Model(&model.Order{}).Where("operator_id = ?", operator.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	// t.Run("should return an array of orders", func(t *testing.T) {
	// 	seedOrder(t, db, operator.ID)
	// 	res := executeRequest(r, http.MethodGet, "/api/order", nil)
	// 	assert.Equal(t, http.StatusOK, res.Code)
	// })

	// t.Run("should return an array with one order", func(t *testing.T) {
	// 	tableNumber := uint(10)

	// 	order := &model.Order{
	// 		Type:        "BALCAO",
	// 		Priority:    "NORMAL",
	// 		Status:      "ABERTO",
	// 		TableNumber: &tableNumber,
	// 		OperatorID:  &operator.ID,
	// 	}

	// 	if err := db.Create(order).Error; err != nil {
	// 		t.Fatalf("❌ error: %v", err)
	// 	}

	// 	url := fmt.Sprintf("/api/order?table_number=%d", tableNumber)
	// 	res := executeRequest(r, http.MethodGet, url, nil)
	// 	assert.Equal(t, http.StatusOK, res.Code)

	// 	var orders []dto.OrderOutput
	// 	err := json.Unmarshal(res.Body.Bytes(), &orders)
	// 	assert.NoError(t, err)
	// 	assert.Len(t, orders, 1)
	// })

	t.Run("should approve an order successfully", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/approve", order.ID)
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "CONFIRMADO")
	})

	t.Run("should fail when trying approve an order with non-existent id", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/approve", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		assertOrderStatus(t, db, order.ID, order.Status)
	})

	t.Run("should fail when trying approve an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/approve", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should cancel an order successfully", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/canceled", order.ID)
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "CANCELADO")
	})

	t.Run("should fail when trying to cancel an order with non-existent id", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/canceled", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		assertOrderStatus(t, db, order.ID, order.Status)
	})

	t.Run("should fail when trying to cancel an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/canceled", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should complete an order successfully", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/completed", order.ID)
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "FINALIZADO")
	})

	t.Run("should fail when trying to complete an order with non-existent id", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/completed", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		assertOrderStatus(t, db, order.ID, order.Status)
	})

	t.Run("should fail when trying to complete an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/completed", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should set the order status to sent for delivery successfully ", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/delivery", order.ID)
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "SAIU_ENTREGA")
	})

	t.Run("should fail when trying to set the order status to sent for delivery with non-existent id", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/delivery", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		assertOrderStatus(t, db, order.ID, order.Status)
	})

	t.Run("should fail when trying to set the order status to sent for delivery invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/delivery", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should set the order status to ready successfully", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/ready", order.ID)
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "PRONTO")
	})

	t.Run("should fail when trying to set the order status to ready with non-existent id", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/ready", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		assertOrderStatus(t, db, order.ID, order.Status)
	})

	t.Run("should fail when trying to set the order status to ready with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/ready", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should set the order status to working successfully", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/working", order.ID)
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "EM_PREPARO")
	})

	t.Run("should fail when trying to set the order status to working with non-existent id", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/working", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		assertOrderStatus(t, db, order.ID, order.Status)
	})

	t.Run("should fail when trying to set the order status to working with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/working", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})
}

func seedOrder(t *testing.T, db *gorm.DB, operatorID uuid.UUID) *model.Order {
	order := &model.Order{
		Type:       "BALCAO",
		Priority:   "NORMAL",
		Status:     "ABERTO",
		OperatorID: &operatorID,
	}

	if err := db.Create(order).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return order
}

func assertOrderStatus(t *testing.T, db *gorm.DB, orderID uuid.UUID, expectedStatus string) {
	t.Helper()
	var result model.Order
	err := db.First(&result, "id = ?", orderID).Error
	assert.NoError(t, err)
	assert.Equal(t, expectedStatus, result.Status)
}
