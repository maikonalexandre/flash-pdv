package handler

import (
	"encoding/json"
	"net/http"

	"flash-pdv/src/dto"
	"flash-pdv/src/service"

	"github.com/go-chi/chi/v5"
	"github.com/go-playground/validator/v10"
)

type OperatorHandler struct {
	service   service.OperatorService
	validator *validator.Validate
}

func NewOperatorHandler(s service.OperatorService) *OperatorHandler {
	return &OperatorHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *OperatorHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateOperatorInput

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		http.Error(w, "invalid JSON", http.StatusBadRequest)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		http.Error(w, err.Error(), http.StatusBadRequest)
		return
	}

	if err := h.service.Create(input); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *OperatorHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	if id == "" {
		http.Error(w, "missing id in URL", http.StatusBadRequest)
		return
	}

	if err := h.service.Delete(id); err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
