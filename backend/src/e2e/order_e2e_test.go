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
	productRepo := repository.NewProductRepository(db)
	tableRepo := repository.NewTableRepository(db)
	commandRepo := repository.NewCommandRepository(db)
	service := service.NewOrderService(repo, productRepo, tableRepo, commandRepo)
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

	pizza := seedProduct(t, db, "Pizza a moda", 3700,
		model.ModifiersGroup{
			Name: "Borda", Type: "UNICO", MinSelections: 0, MaxSelections: 1,
			Options: []model.Option{{Name: "Borda de cheddar", Price: 400}, {Name: "Borda de catupiry", Price: 500}},
		},
		model.ModifiersGroup{
			Name: "Adicionais", Type: "MULTIPLO", MinSelections: 0, MaxSelections: 2,
			Options: []model.Option{{Name: "Azeitona extra", Price: 100}, {Name: "Bacon", Price: 300}},
		},
	)

	soda := seedProduct(t, db, "Refrigerante", 500,
		model.ModifiersGroup{
			Name: "Extras", Type: "MULTIPLO", MinSelections: 0, MaxSelections: 1,
			Options: []model.Option{{Name: "Gelo e limão", Price: 100}},
		},
	)

	water := seedProduct(t, db, "Água", 300)

	steak := seedProduct(t, db, "Picanha", 6000,
		model.ModifiersGroup{
			Name: "Ponto da carne", Type: "UNICO", MinSelections: 1, MaxSelections: 1,
			Options: []model.Option{{Name: "Ao ponto", Price: 0}, {Name: "Bem passada", Price: 0}},
		},
	)

	t.Run("should create a order successfully and compute subtotal and total", func(t *testing.T) {
		// subtotal = 2 * (3700 + 400 + 100) + 1 * 500 = 8900
		// total = 8900 - 900 (discount) + 890 (service tax) = 8890
		input := dto.CreateOrderInput{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Discount:   900,
			ServiceTax: 890,
			Products: []*dto.OrderProductInput{
				{
					ID:     pizza.ID,
					Amount: 2,
					Notes:  "Sem cebola",
					Options: []*dto.OrderModifiersOptions{
						{ID: findOptionID(t, pizza, "Borda de cheddar")},
						{ID: findOptionID(t, pizza, "Azeitona extra")},
					},
				},
				{
					ID:     soda.ID,
					Amount: 1,
				},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		var body struct {
			Data dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		var order model.Order
		err := db.Preload("Items.Options").First(&order, "id = ?", body.Data.ID).Error
		assert.NoError(t, err)

		assert.Equal(t, "CONFIRMADO", order.Status)
		assert.Equal(t, operator.ID, *order.OperatorID)
		assert.Equal(t, uint(8900), order.Subtotal)
		assert.Equal(t, uint(8890), order.TotalPrice)
		assert.Len(t, order.Items, 2)

		var pizzaItem model.OrderItem
		for _, item := range order.Items {
			if item.Name == "Pizza a moda" {
				pizzaItem = item
			}
		}

		assert.Equal(t, uint(2), pizzaItem.Amount)
		assert.Equal(t, uint(3700), pizzaItem.UnitPrice)
		assert.Equal(t, uint(8400), pizzaItem.TotalPrice, "item total should include the options")
		assert.Equal(t, "Sem cebola", pizzaItem.Notes)
		assert.Equal(t, pizza.ID, *pizzaItem.ProductID)
		assert.Len(t, pizzaItem.Options, 2)
	})

	t.Run("should use the registered product data instead of the values sent by the client", func(t *testing.T) {
		payload := map[string]any{
			"type": "BALCAO",
			"products": []map[string]any{
				{
					"id":     soda.ID,
					"name":   "Produto inventado",
					"price":  1,
					"amount": 1,
					"options": []map[string]any{
						{"id": findOptionID(t, soda, "Gelo e limão"), "name": "Outro nome", "price": 1},
					},
				},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", payload, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		var body struct {
			Data dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		if assert.Len(t, body.Data.Items, 1) {
			item := body.Data.Items[0]
			assert.Equal(t, "Refrigerante", item.Name)
			assert.Equal(t, soda.Description, item.Description)
			assert.Equal(t, uint(500), item.UnitPrice)
			assert.Equal(t, uint(600), item.TotalPrice)

			if assert.Len(t, item.Options, 1) {
				assert.Equal(t, "Gelo e limão", item.Options[0].Name)
				assert.Equal(t, uint(100), item.Options[0].Price)
			}
		}

		assert.Equal(t, uint(600), body.Data.Subtotal)
		assert.Equal(t, uint(600), body.Data.TotalPrice)
	})

	t.Run("should fail to create an order with a product without id", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type:     "BALCAO",
			Products: []*dto.OrderProductInput{{Amount: 1}},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create an order with a non-existent product", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type:     "BALCAO",
			Products: []*dto.OrderProductInput{{ID: uuid.New(), Amount: 1}},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when an option does not belong to the product", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type: "BALCAO",
			Products: []*dto.OrderProductInput{
				{
					ID:      soda.ID,
					Amount:  1,
					Options: []*dto.OrderModifiersOptions{{ID: findOptionID(t, pizza, "Bacon")}},
				},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when more options than allowed are selected in a group", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type: "BALCAO",
			Products: []*dto.OrderProductInput{
				{
					ID:     pizza.ID,
					Amount: 1,
					Options: []*dto.OrderModifiersOptions{
						{ID: findOptionID(t, pizza, "Borda de cheddar")},
						{ID: findOptionID(t, pizza, "Borda de catupiry")},
					},
				},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when a required group has no option selected", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type:     "BALCAO",
			Products: []*dto.OrderProductInput{{ID: steak.ID, Amount: 1}},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should limit the total to zero when the discount is greater than the order value", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type:     "BALCAO",
			Discount: 1000,
			Products: []*dto.OrderProductInput{{ID: water.ID, Amount: 1}},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		var body struct {
			Data dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Equal(t, uint(300), body.Data.Subtotal)
		assert.Equal(t, uint(0), body.Data.TotalPrice)
	})

	t.Run("should create a delivery order with delivery tax and address", func(t *testing.T) {
		// total = 3700 + 700 (delivery tax) = 4400
		input := dto.CreateOrderInput{
			Type:                    "DELIVERY",
			ClientName:              "Maria Silva",
			ClientPhone:             "11999999999",
			DeliveryAddressStreet:   "Rua Nova",
			DeliveryAddressNumber:   "42",
			DeliveryAddressDistrict: "Centro",
			DeliveryTax:             700,
			Products: []*dto.OrderProductInput{
				{ID: pizza.ID, Amount: 1},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		var body struct {
			Data dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		var order model.Order
		assert.NoError(t, db.First(&order, "id = ?", body.Data.ID).Error)

		assert.Equal(t, uint(3700), order.Subtotal)
		assert.Equal(t, uint(4400), order.TotalPrice)
		assert.Equal(t, "Rua Nova", order.DeliveryAddressStreet)
		assert.Equal(t, "42", order.DeliveryAddressNumber)
		assert.Equal(t, "Centro", order.DeliveryAddressDistrict)
	})

	t.Run("should create a table order with the table number", func(t *testing.T) {
		tableNumber := uint(7)
		assert.NoError(t, db.Create(&model.Table{Number: tableNumber}).Error)

		input := dto.CreateOrderInput{
			Type:        "MESA",
			TableNumber: &tableNumber,
			Products: []*dto.OrderProductInput{
				{ID: soda.ID, Amount: 1},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		var body struct {
			Data dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		var order model.Order
		assert.NoError(t, db.First(&order, "id = ?", body.Data.ID).Error)
		assert.Equal(t, tableNumber, *order.TableNumber)
	})

	t.Run("should fail to create a table order when the table does not exist", func(t *testing.T) {
		tableNumber := uint(999)

		input := dto.CreateOrderInput{
			Type:        "MESA",
			TableNumber: &tableNumber,
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to open a second active order on the same table", func(t *testing.T) {
		tableNumber := uint(8)
		assert.NoError(t, db.Create(&model.Table{Number: tableNumber}).Error)

		input := dto.CreateOrderInput{
			Type:        "MESA",
			TableNumber: &tableNumber,
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		res = executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Order{}).Where("table_number = ?", tableNumber).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should open a new order on a table whose previous order is closed", func(t *testing.T) {
		tableNumber := uint(9)
		assert.NoError(t, db.Create(&model.Table{Number: tableNumber}).Error)

		closed := &model.Order{
			Type:        "MESA",
			Status:      "FINALIZADO",
			TableNumber: &tableNumber,
			OperatorID:  &operator.ID,
		}
		assert.NoError(t, db.Create(closed).Error)

		input := dto.CreateOrderInput{
			Type:        "MESA",
			TableNumber: &tableNumber,
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)
	})

	t.Run("should fail to create a command order when the command does not exist", func(t *testing.T) {
		commandNumber := uint(999)

		input := dto.CreateOrderInput{
			Type:          "COMANDA",
			CommandNumber: &commandNumber,
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to open a second active order on the same command", func(t *testing.T) {
		commandNumber := uint(5)
		assert.NoError(t, db.Create(&model.Command{Number: commandNumber}).Error)

		input := dto.CreateOrderInput{
			Type:          "COMANDA",
			CommandNumber: &commandNumber,
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		res = executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusConflict, res.Code)
	})

	t.Run("should fail to create a table order without table number", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type: "MESA",
			Products: []*dto.OrderProductInput{
				{ID: soda.ID, Amount: 1},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create a delivery order without address", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type: "DELIVERY",
			Products: []*dto.OrderProductInput{
				{ID: pizza.ID, Amount: 1},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create an order with invalid type", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type: "INVALIDO",
			Products: []*dto.OrderProductInput{
				{ID: soda.ID, Amount: 1},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create an order with a product without amount", func(t *testing.T) {
		input := dto.CreateOrderInput{
			Type: "BALCAO",
			Products: []*dto.OrderProductInput{
				{ID: soda.ID},
			},
		}

		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", input, operator.ID)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should list only the orders of the given table number", func(t *testing.T) {
		tableNumber, otherTableNumber := uint(10), uint(11)

		order := &model.Order{
			Type: "MESA", Status: "CONFIRMADO",
			TableNumber: &tableNumber,
			OperatorID:  &operator.ID,
		}
		assert.NoError(t, db.Create(order).Error)

		other := &model.Order{
			Type: "MESA", Status: "CONFIRMADO",
			TableNumber: &otherTableNumber,
			OperatorID:  &operator.ID,
		}
		assert.NoError(t, db.Create(other).Error)

		url := fmt.Sprintf("/api/order/list?table_number=%d", tableNumber)
		res := executeRequest(r, http.MethodGet, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		if assert.Len(t, body.Data, 1) {
			assert.Equal(t, order.ID, body.Data[0].ID)
			assert.Equal(t, tableNumber, body.Data[0].TableNumber)
		}
	})

	t.Run("should list only the orders of the given command number", func(t *testing.T) {
		commandNumber, otherCommandNumber := uint(20), uint(21)

		order := &model.Order{
			Type: "COMANDA", Status: "CONFIRMADO",
			CommandNumber: &commandNumber,
			OperatorID:    &operator.ID,
		}
		assert.NoError(t, db.Create(order).Error)

		other := &model.Order{
			Type: "COMANDA", Status: "CONFIRMADO",
			CommandNumber: &otherCommandNumber,
			OperatorID:    &operator.ID,
		}
		assert.NoError(t, db.Create(other).Error)

		url := fmt.Sprintf("/api/order/list?command_number=%d", commandNumber)
		res := executeRequest(r, http.MethodGet, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.OrderOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		if assert.Len(t, body.Data, 1) {
			assert.Equal(t, order.ID, body.Data[0].ID)
			assert.Equal(t, commandNumber, body.Data[0].CommandNumber)
		}
	})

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

	t.Run("should close an order with total zero without payments", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, dto.CloseOrderInput{})
		assert.Equal(t, http.StatusOK, res.Code)

		assertOrderStatus(t, db, order.ID, "FINALIZADO")

		var count int64
		db.Model(&model.Payment{}).Where("order_id = ?", order.ID).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should fail to close an order with no payments when the total is greater than zero", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)

		url := fmt.Sprintf("/api/order/%s/close", order.ID)
		res := executeRequest(r, http.MethodPatch, url, dto.CloseOrderInput{})
		assert.Equal(t, http.StatusBadRequest, res.Code)

		assertOrderStatus(t, db, order.ID, "ABERTO")
	})

	t.Run("should add products to an order and recompute subtotal and total", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)

		// seeded subtotal = 2400; new products = 2 * (500 + 100) + 1 * 300 = 1500
		// subtotal = 3900; total = 3900 - 400 (discount) + 300 (service tax) = 3800
		assert.NoError(t, db.Model(&model.Order{}).Where("id = ?", order.ID).Updates(map[string]any{
			"discount":    400,
			"service_tax": 300,
		}).Error)

		payload := dto.AddOrderProduct{
			Products: []*dto.OrderProductInput{
				{
					ID:     soda.ID,
					Amount: 2,
					Options: []*dto.OrderModifiersOptions{
						{ID: findOptionID(t, soda, "Gelo e limão")},
					},
				},
				{ID: water.ID, Amount: 1},
			},
		}

		url := fmt.Sprintf("/api/order/%s/add/products", order.ID)
		res := executeRequest(r, http.MethodPost, url, payload)
		assert.Equal(t, http.StatusCreated, res.Code)

		var result model.Order
		err := db.Preload("Items.Options").First(&result, "id = ?", order.ID).Error
		assert.NoError(t, err)

		assert.Equal(t, uint(3900), result.Subtotal)
		assert.Equal(t, uint(3800), result.TotalPrice)
		assert.Len(t, result.Items, 3)

		var sodaItem model.OrderItem
		for _, item := range result.Items {
			if item.Name == "Refrigerante" {
				sodaItem = item
			}
		}

		assert.Equal(t, uint(2), sodaItem.Amount)
		assert.Equal(t, uint(500), sodaItem.UnitPrice)
		assert.Equal(t, uint(1200), sodaItem.TotalPrice)
		assert.Len(t, sodaItem.Options, 1)
	})

	t.Run("should fail to add a non-existent product to an order", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		payload := dto.AddOrderProduct{
			Products: []*dto.OrderProductInput{{ID: uuid.New(), Amount: 1}},
		}

		url := fmt.Sprintf("/api/order/%s/add/products", order.ID)
		res := executeRequest(r, http.MethodPost, url, payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to add products to a non-existent order", func(t *testing.T) {
		payload := dto.AddOrderProduct{
			Products: []*dto.OrderProductInput{
				{ID: soda.ID, Amount: 1},
			},
		}

		url := fmt.Sprintf("/api/order/%s/add/products", uuid.New())
		res := executeRequest(r, http.MethodPost, url, payload)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to add products to an order with invalid uuid", func(t *testing.T) {
		payload := dto.AddOrderProduct{
			Products: []*dto.OrderProductInput{
				{ID: soda.ID, Amount: 1},
			},
		}

		res := executeRequest(r, http.MethodPost, "/api/order/invalid-uuid/add/products", payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to add products without amount", func(t *testing.T) {
		order := seedOrder(t, db, operator.ID)

		payload := dto.AddOrderProduct{
			Products: []*dto.OrderProductInput{
				{ID: soda.ID},
			},
		}

		url := fmt.Sprintf("/api/order/%s/add/products", order.ID)
		res := executeRequest(r, http.MethodPost, url, payload)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to add products to a closed order", func(t *testing.T) {
		order, _ := seedOrderWithItem(t, db, operator.ID)
		closeOrder(t, r, order.ID, order.TotalPrice)

		payload := dto.AddOrderProduct{
			Products: []*dto.OrderProductInput{
				{ID: soda.ID, Amount: 1},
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

func seedProduct(t *testing.T, db *gorm.DB, name string, price uint, groups ...model.ModifiersGroup) *model.Product {
	t.Helper()

	product := &model.Product{
		Name:            name,
		Description:     name + " (descrição)",
		Price:           price,
		ModifiersGroups: groups,
	}

	if err := db.Create(product).Error; err != nil {
		t.Fatalf("❌ error: %v", err)
	}

	return product
}

func findOptionID(t *testing.T, product *model.Product, name string) uuid.UUID {
	t.Helper()

	for _, group := range product.ModifiersGroups {
		for _, op := range group.Options {
			if op.Name == name {
				return op.ID
			}
		}
	}

	t.Fatalf("option %s not found in product %s", name, product.Name)
	return uuid.Nil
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

func executeRequestWithClaims(handler http.Handler, method, path string, body any, operatorID uuid.UUID) *httptest.ResponseRecorder {
	var buf bytes.Buffer
	if body != nil {
		json.NewEncoder(&buf).Encode(body)
	}

	ctx := context.WithValue(context.Background(), "user_claims", &utils.Claims{
		OperatorID: operatorID,
	})

	req := httptest.NewRequestWithContext(ctx, method, path, &buf)
	req.Header.Set("Content-Type", "application/json")

	rr := httptest.NewRecorder()
	handler.ServeHTTP(rr, req)
	return rr
}
