package handler

import (
	"encoding/json"
	"errors"
	"net/http"

	"flash-pdv/src/dto"
	"flash-pdv/src/model"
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
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Create(input); err != nil {
		switch {
		case errors.Is(err, model.ErrOperatorAlreadyExists):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *OperatorHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	v := validator.New()
	if err := v.Var(id, "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, "invalid uuid", nil)
		return
	}

	if err := h.service.Delete(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOperatorNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *OperatorHandler) FindAll(w http.ResponseWriter, r *http.Request) {
	data, err := h.service.FindAll()

	if err != nil {
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
		return
	}

	respondWithJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "ok",
		Data:    data,
	})
}
