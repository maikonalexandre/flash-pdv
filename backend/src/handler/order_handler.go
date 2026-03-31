package handler

import (
	"encoding/json"
	"net/http"

	"flash-pdv/src/dto"
	"flash-pdv/src/service"
	"flash-pdv/src/utils"

	"github.com/go-playground/validator/v10"
)

type OrderHandler struct {
	service   service.OrderService
	validator *validator.Validate
}

func NewOrderHandler(s service.OrderService) *OrderHandler {
	return &OrderHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *OrderHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateOrderInput

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		http.Error(w, "invalid JSON", http.StatusBadRequest)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	claims, ok := r.Context().Value("user_claims").(*utils.Claims)
	if !ok {
		http.Error(w, "something went wrong", http.StatusInternalServerError)
		return
	}

	if err := h.service.Create(claims.OperatorID, input); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
}
