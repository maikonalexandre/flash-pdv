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
	"time"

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
	r.Get("/api/order/list", orderHandler.List)
	r.Get("/api/order/{id}", orderHandler.GetById)
	r.Patch("/api/order/{id}/delivery-info", orderHandler.UpdateDeliveryInfo)
	r.Patch("/api/order/{id}/approve", orderHandler.Approve)
	r.Patch("/api/order/{id}/canceled", orderHandler.Canceled)
	r.Patch("/api/order/{id}/completed", orderHandler.Completed)
	r.Patch("/api/order/{id}/delivery", orderHandler.OutForDelivery)
	r.Patch("/api/order/{id}/ready", orderHandler.Ready)
	r.Patch("/api/order/{id}/working", orderHandler.Working)
	r.Post("/api/order/{id}/add/products", orderHandler.AddProducts)
	r.Delete("/api/order/{id}/products/{itemId}", orderHandler.RemoveProduct)
	r.Patch("/api/order/{id}/close", orderHandler.Close)

	// r.Get("/api/order", orderHandler.List)

	operator := &model.Operator{
		Name:  "order_1",
		Login: "order1",
		Pin:   "0000",
		Role:  "ADMIN",
	}

	db.Create(operator)

	// t.Run("should create a order successfully", func(t *testing.T) {
	// 	input := dto.CreateOrderInput{
	// 		Type:     "BALCAO",
	// 		Priority: "NORMAL",
	// 		Products: []*dto.OrderProductInput{{
	// 			Amount:     1,
	// 			Name:       "Pizza a moda",
	// 			Price:      3700,
	// 			Categories: []string{"ALIMENTOS"},
	// 			Modifiers: []*dto.OrderProductModifiers{{
	// 				Name: "Bordas",
	// 				Options: []*dto.OrderModifiersOptions{{
	// 					Name:  "Cheddar",
	// 					Price: 400,
	// 				},
	// 				},
	// 			},
	// 			},
	// 		},
	// 		},
	// 	}

	// 	ctx := context.WithValue(context.Background(), "user_claims", &utils.Claims{
	// 		OperatorID: operator.ID,
	// 	})

	// 	body, _ := json.Marshal(input)
	// 	req, _ := http.NewRequestWithContext(ctx, http.MethodPost, "/api/order", bytes.NewBuffer(body))

	// 	w := httptest.NewRecorder()
	// 	r.ServeHTTP(w, req)

	// 	assert.Equal(t, http.StatusCreated, w.Code)

	// 	var count int64
	// 	db.Model(&model.Order{}).Where("operator_id = ?", operator.ID).Count(&count)
	// 	assert.Equal(t, int64(1), count)
	// })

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

	t.Run("should remove an order item successfully", func(t *testing.T) {
		order, item := seedOrderWithItem(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/products/%s", order.ID, item.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var count int64
		db.Model(&model.OrderItem{}).Where("id = ?", item.ID).Count(&count)
		assert.Equal(t, int64(0), count)

		var updatedOrder model.Order
		assert.NoError(t, db.First(&updatedOrder, "id = ?", order.ID).Error)
		assert.Equal(t, uint(0), updatedOrder.Subtotal)
		assert.Equal(t, uint(0), updatedOrder.TotalPrice)
	})

	t.Run("should fail to remove a non-existent order item", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/products/%s", order.ID, "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to remove an order item with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodDelete, "/api/order/invalid-uuid/products/invalid-uuid", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should list orders filtered by multiple statuses ordered by created_at ascending", func(t *testing.T) {
		now := time.Now()

		oldest := &model.Order{
			Base: model.Base{CreatedAt: now.Add(-2 * time.Hour)},
			Type: "BALCAO", Priority: "NORMAL", Status: "ABERTO",
			OperatorID: &operator.ID,
		}
		assert.NoError(t, db.Create(oldest).Error)

		middle := &model.Order{
			Base: model.Base{CreatedAt: now.Add(-1 * time.Hour)},
			Type: "BALCAO", Priority: "NORMAL", Status: "EM_PREPARO",
			OperatorID: &operator.ID,
		}
		assert.NoError(t, db.Create(middle).Error)

		excluded := &model.Order{
			Base: model.Base{CreatedAt: now},
			Type: "BALCAO", Priority: "NORMAL", Status: "FINALIZADO",
			OperatorID: &operator.ID,
		}
		assert.NoError(t, db.Create(excluded).Error)

		res := executeRequest(r, http.MethodGet, "/api/order/list?status=ABERTO,EM_PREPARO", nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		oldestIndex, middleIndex, excludedIndex := -1, -1, -1
		for i, o := range body.Data {
			switch o.ID {
			case oldest.ID:
				oldestIndex = i
			case middle.ID:
				middleIndex = i
			case excluded.ID:
				excludedIndex = i
			}
		}

		assert.GreaterOrEqual(t, oldestIndex, 0, "oldest order should be present")
		assert.GreaterOrEqual(t, middleIndex, 0, "middle order should be present")
		assert.Equal(t, -1, excludedIndex, "order with excluded status should not be present")
		assert.Less(t, oldestIndex, middleIndex, "orders should be sorted oldest first")
	})

	t.Run("should get an order by id successfully", func(t *testing.T) {
		order, item := seedOrderWithItem(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s", order.ID)
		res := executeRequest(r, http.MethodGet, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Equal(t, order.ID, body.Data.ID)
		assert.Len(t, body.Data.Items, 1)
		assert.Equal(t, item.Name, body.Data.Items[0].Name)
	})

	t.Run("should fail to get a non-existent order by id", func(t *testing.T) {
		url := fmt.Sprintf("/api/order/%s", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodGet, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to get an order by invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/order/invalid-uuid", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should update a delivery order's delivery info successfully", func(t *testing.T) {
		order := seedDeliveryOrder(t, db, operator.ID)

		payload := map[string]any{
			"client_name":               "Maria Silva",
			"client_phone":              "11999999999",
			"delivery_address_street":   "Rua Nova",
			"delivery_address_number":   "42",
			"delivery_address_district": "Centro",
		}

		url := fmt.Sprintf("/api/order/%s/delivery-info", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var updated model.Order
		assert.NoError(t, db.First(&updated, "id = ?", order.ID).Error)
		assert.Equal(t, "Maria Silva", updated.ClientName)
		assert.Equal(t, "Rua Nova", updated.DeliveryAddressStreet)
		assert.Equal(t, "42", updated.DeliveryAddressNumber)
	})

	t.Run("should fail to update delivery info when required fields are missing", func(t *testing.T) {
		order := seedDeliveryOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/delivery-info", order.ID)
		res := executeRequest(r, http.MethodPatch, url, map[string]any{})
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to update delivery info on a non-delivery order", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		payload := map[string]any{
			"client_name":               "Maria Silva",
			"client_phone":              "11999999999",
			"delivery_address_street":   "Rua Nova",
			"delivery_address_number":   "42",
			"delivery_address_district": "Centro",
		}

		url := fmt.Sprintf("/api/order/%s/delivery-info", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to update delivery info for a non-existent order", func(t *testing.T) {
		payload := map[string]any{
			"client_name":               "Maria Silva",
			"client_phone":              "11999999999",
			"delivery_address_street":   "Rua Nova",
			"delivery_address_number":   "42",
			"delivery_address_district": "Centro",
		}

		url := fmt.Sprintf("/api/order/%s/delivery-info", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to update delivery info with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/delivery-info", map[string]any{})
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should close an order with a single payment successfully", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)

		payload := dto.CloseOrderInput{
			Payments: []dto.ClosePaymentInput{
				{Method: "PIX", Amount: order.TotalPrice},
			},
		}

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "FINALIZADO")

		var count int64
		db.Model(&model.Payment{}).Where("order_id = ?", order.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should close an order with split payments and compute change for cash", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)
		amountReceived := uint(1500)

		payload := dto.CloseOrderInput{
			Payments: []dto.ClosePaymentInput{
				{Method: "DINHEIRO", Amount: 1400, AmountReceived: &amountReceived},
				{Method: "PIX", Amount: 1000},
			},
		}

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data.Payments, 2)

		var cashPayment *dto.PaymentOutput
		for i, p := range body.Data.Payments {
			if p.Method == "DINHEIRO" {
				cashPayment = &body.Data.Payments[i]
			}
		}

		if assert.NotNil(t, cashPayment) {
			if assert.NotNil(t, cashPayment.ChangeAmount) {
				assert.Equal(t, uint(100), *cashPayment.ChangeAmount)
			}
		}
	})

	t.Run("should fail to close an order when payments total does not match order total", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)

		payload := dto.CloseOrderInput{
			Payments: []dto.ClosePaymentInput{
				{Method: "PIX", Amount: 1000},
			},
		}

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)

		assertOrderStatus(t, db, order.ID, "ABERTO")
	})

	t.Run("should fail to close an order when amount received is less than the cash payment amount", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)
		amountReceived := uint(1000)

		payload := dto.CloseOrderInput{
			Payments: []dto.ClosePaymentInput{
				{Method: "DINHEIRO", Amount: order.TotalPrice, AmountReceived: &amountReceived},
			},
		}

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)

		assertOrderStatus(t, db, order.ID, "ABERTO")
	})

	t.Run("should fail to close an order missing amount_received for a cash payment", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)

		payload := dto.CloseOrderInput{
			Payments: []dto.ClosePaymentInput{
				{Method: "DINHEIRO", Amount: order.TotalPrice},
			},
		}

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to close an already closed order", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)
		closeOrder(t, r, order.ID, order.TotalPrice)

		payload := dto.CloseOrderInput{
			Payments: []dto.ClosePaymentInput{
				{Method: "PIX", Amount: order.TotalPrice},
			},
		}

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusConflict, res.Code)
	})

	t.Run("should fail to close a non-existent order", func(t *testing.T) {
		payload := dto.CloseOrderInput{
			Payments: []dto.ClosePaymentInput{
				{Method: "PIX", Amount: 1000},
			},
		}

		url := fmt.Sprintf("/api/order/%s/close", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPatch, url, payload)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to close an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPatch, "/api/order/invalid-uuid/close", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to close an order with no payments", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, dto.CloseOrderInput{})
		assert.Equal(t, http.StatusBadRequest, res.Code)

		assertOrderStatus(t, db, order.ID, "ABERTO")
	})

	t.Run("should fail to add products to a closed order", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)
		closeOrder(t, r, order.ID, order.TotalPrice)

		payload := dto.AddOrderProduct{
			Products: []*dto.OrderProductInput{
				{Name: "Refrigerante", Price: 500, Amount: 1},
			},
		}

		url := fmt.Sprintf("/api/order/%s/add/products", order.ID)
		res := executeRequest(r, http.MethodPost, url, payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to remove a product from a closed order", func(t *testing.T) {
		order, item := seedOrderWithItem(t, db, operator.ID)
		closeOrder(t, r, order.ID, order.TotalPrice)

		url := fmt.Sprintf("/api/order/%s/products/%s", order.ID, item.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to update delivery info on a closed order", func(t *testing.T) {
		order := seedDeliveryOrder(t, db, operator.ID)
		assert.NoError(t, db.Model(&model.Order{}).Where("id = ?", order.ID).Update("total_price", 1000).Error)
		closeOrder(t, r, order.ID, 1000)

		payload := map[string]any{
			"client_name":               "Maria Silva",
			"client_phone":              "11999999999",
			"delivery_address_street":   "Rua Nova",
			"delivery_address_number":   "42",
			"delivery_address_district": "Centro",
		}

		url := fmt.Sprintf("/api/order/%s/delivery-info", order.ID)
		res := executeRequest(r, http.MethodPatch, url, payload)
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

func seedOrderWithItem(t *testing.T, db *gorm.DB, operatorID uuid.UUID) (*model.Order, *model.OrderItem) {
	// item contribution = amount * (unitPrice + optionsTotal) = 2 * (1000 + 200) = 2400
	order := &model.Order{
		Type:       "BALCAO",
		Priority:   "NORMAL",
		Status:     "ABERTO",
		OperatorID: &operatorID,
		Subtotal:   2400,
		TotalPrice: 2400,
	}

	if err := db.Create(order).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	item := &model.OrderItem{
		OrderID:    &order.ID,
		Name:       "Pizza a moda",
		Amount:     2,
		UnitPrice:  1000,
		TotalPrice: 2000,
		Options: []model.OrderItemOption{
			{Name: "Borda recheada", Price: 200},
		},
	}

	if err := db.Create(item).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return order, item
}

func seedDeliveryOrder(t *testing.T, db *gorm.DB, operatorID uuid.UUID) *model.Order {
	order := &model.Order{
		Type:                    "DELIVERY",
		Priority:                "NORMAL",
		Status:                  "ABERTO",
		OperatorID:              &operatorID,
		ClientName:              "Joao Souza",
		ClientPhone:             "11988887777",
		DeliveryAddressStreet:   "Rua Antiga",
		DeliveryAddressNumber:   "10",
		DeliveryAddressDistrict: "Bairro Antigo",
	}

	if err := db.Create(order).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return order
}

func closeOrder(t *testing.T, r http.Handler, orderID uuid.UUID, amount uint) {
	t.Helper()

	payload := dto.CloseOrderInput{
		Payments: []dto.ClosePaymentInput{
			{Method: "PIX", Amount: amount},
		},
	}

	url := fmt.Sprintf("/api/order/%s/close", orderID)
	res := executeRequest(r, http.MethodPatch, url, payload)

	if res.Code != http.StatusOK {
		t.Fatalf("failed to close order for test setup: status=%d body=%s", res.Code, res.Body.String())
	}
}

func assertOrderStatus(t *testing.T, db *gorm.DB, orderID uuid.UUID, expectedStatus string) {
	t.Helper()
	var result model.Order
	err := db.First(&result, "id = ?", orderID).Error
	assert.NoError(t, err)
	assert.Equal(t, expectedStatus, result.Status)
}
