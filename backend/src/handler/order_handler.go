package handler

import (
	"encoding/json"
	"errors"
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/service"
	"flash-pdv/src/utils"
	"net/http"
	"strconv"

	"github.com/go-chi/chi/v5"
	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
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
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	claims, ok := r.Context().Value("user_claims").(*utils.Claims)
	if !ok {
		respondWithError(w, http.StatusInternalServerError, "something went wrong", nil)
		return
	}

	if err := h.service.Create(claims.OperatorID, input); err != nil {
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
		return
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *OrderHandler) List(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()
	rawTableNumber := query.Get("table_number")
	rawCommandNumber := query.Get("command_number")

	if rawTableNumber == "" {
		rawTableNumber = "0"
	}

	if rawCommandNumber == "" {
		rawCommandNumber = "0"
	}

	tableNumber, err := strconv.ParseUint(rawTableNumber, 10, 64)
	commandNumber, err := strconv.ParseUint(rawCommandNumber, 10, 64)

	if err != nil {
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
		return
	}

	orders, err := h.service.List(model.OrderFilters{
		TableNumber:   uint(tableNumber),
		CommandNumber: uint(commandNumber),
		Status:        query.Get("status"),
		Type:          query.Get("type"),
	})

	if err != nil {
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
		return
	}

	respondWithJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Data:    orders,
		Message: "ok",
	})
}

func (h *OrderHandler) Approve(w http.ResponseWriter, r *http.Request) {
	v := validator.New()
	if err := v.Var(chi.URLParam(r, "id"), "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Approve(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOrderNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusOK)
}

func (h *OrderHandler) Working(w http.ResponseWriter, r *http.Request) {
	v := validator.New()
	if err := v.Var(chi.URLParam(r, "id"), "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Working(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOrderNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusOK)
}

func (h *OrderHandler) Ready(w http.ResponseWriter, r *http.Request) {
	v := validator.New()
	if err := v.Var(chi.URLParam(r, "id"), "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Ready(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOrderNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusOK)
}

func (h *OrderHandler) OutForDelivery(w http.ResponseWriter, r *http.Request) {
	v := validator.New()
	if err := v.Var(chi.URLParam(r, "id"), "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.OutForDelivery(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOrderNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusOK)
}

func (h *OrderHandler) Completed(w http.ResponseWriter, r *http.Request) {
	v := validator.New()
	if err := v.Var(chi.URLParam(r, "id"), "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}
	if err := h.service.Completed(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOrderNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusOK)
}

func (h *OrderHandler) Canceled(w http.ResponseWriter, r *http.Request) {
	v := validator.New()
	if err := v.Var(chi.URLParam(r, "id"), "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Canceled(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOrderNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusOK)
}

func (h *OrderHandler) AddProducts(w http.ResponseWriter, r *http.Request) {
	var input dto.AddOrderProduct

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	v := validator.New()
	if err := v.Var(chi.URLParam(r, "id"), "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.AddProduct(id, input.Products); err != nil {
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
		return
	}

	w.WriteHeader(http.StatusCreated)
}
