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

	t.Run("should fail when trying approve an order with invalid id", func(t *testing.T) {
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
}
