package handler

import (
	"encoding/json"
	"net/http"

	"flash-pdv/src/dto"
	"flash-pdv/src/service"

	"github.com/go-chi/chi/v5"
	"github.com/go-playground/validator/v10"
)

type TableHandler struct {
	service   service.TableService
	validator *validator.Validate
}

func NewTableHandler(s service.TableService) *TableHandler {
	return &TableHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *TableHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateTableInput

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

func (h *TableHandler) Delete(w http.ResponseWriter, r *http.Request) {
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
