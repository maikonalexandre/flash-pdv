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
	"github.com/stretchr/testify/assert"
)

func TestOrder_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewOrderRepository(db)
	service := service.NewOrderService(repo)
	orderHandler := handler.NewOrderHandler(service)

	r := chi.NewRouter()
	r.Post("/api/order", orderHandler.Create)
	r.Post("/api/order/{id}/approve", orderHandler.Approve)
	r.Post("/api/order/{id}/canceled", orderHandler.Canceled)
	r.Post("/api/order/{id}/completed", orderHandler.Completed)
	r.Post("/api/order/{id}/delivery", orderHandler.OutForDelivery)
	r.Post("/api/order/{id}/ready", orderHandler.Ready)
	r.Post("/api/order/{id}/working", orderHandler.Working)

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
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
					Modifiers: []*dto.OrderProductModifiers{
						&dto.OrderProductModifiers{
							Name: "Bordas",
							Options: []*dto.OrderModifiersOptions{
								&dto.OrderModifiersOptions{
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

	t.Run("should approve an order successfully", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/approve", order.ID)
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, "CONFIRMADO", result.Status)
	})

	t.Run("should fail when trying approve an order with non-existent id", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/approve", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, order.Status, result.Status)
	})

	t.Run("should fail when trying approve an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/order/invalid-uuid/approve", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should cancel an order successfully", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/canceled", order.ID)
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, "CANCELADO", result.Status)
	})

	t.Run("should fail when trying to cancel an order with non-existent id", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/canceled", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, order.Status, result.Status)
	})

	t.Run("should fail when trying to cancel an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/order/invalid-uuid/canceled", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should complete an order successfully", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/completed", order.ID)
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, "FINALIZADO", result.Status)
	})

	t.Run("should fail when trying completing an order with non-existent id", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/completed", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, order.Status, result.Status)
	})

	t.Run("should fail when trying completing an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/order/invalid-uuid/completed", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should out for delivery an order successfully", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "SAIU_ENTREGA",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/delivery", order.ID)
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, "SAIU_ENTREGA", result.Status)
	})

	t.Run("should fail when trying to out for delivery an order with non-existent id", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/delivery", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, order.Status, result.Status)
	})

	t.Run("should fail when trying to out for delivery an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/order/invalid-uuid/delivery", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should ready an order successfully", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/ready", order.ID)
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, "PRONTO", result.Status)
	})

	t.Run("should fail when trying ready an order with non-existent id", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/ready", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, order.Status, result.Status)
	})

	t.Run("should fail when trying ready an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/order/invalid-uuid/ready", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should working an order successfully", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/working", order.ID)
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, "EM_PREPARO", result.Status)
	})

	t.Run("should fail when trying working an order with non-existent id", func(t *testing.T) {
		order := &model.Order{
			Type:       "BALCAO",
			Priority:   "NORMAL",
			Status:     "ABERTO",
			OperatorID: operator.ID,
			Products: []*dto.OrderProductInput{
				&dto.OrderProductInput{
					Name:        "Pizza a moda",
					Description: "Mussarela, batata palha, frango catupiri, oregano e frango",
					Price:       3700,
					Category:    "ALIMENTOS",
				},
			},
		}

		err := db.Create(order).Error
		if err != nil {
			t.Fatalf("Something went wrong %v", err)
		}

		url := fmt.Sprintf("/api/order/%s/working", "00000000-0000-0000-0000-000000000000")
		res := executeRequest(r, http.MethodPost, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)

		var result model.Order
		err = db.Where("id = ?", order.ID).First(&result).Error

		assert.NoError(t, err)
		assert.Equal(t, order.Status, result.Status)
	})

	t.Run("should fail when trying working an order with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/order/invalid-uuid/working", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})
}
