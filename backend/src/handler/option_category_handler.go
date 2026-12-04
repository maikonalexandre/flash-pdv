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

type OptionCategoryHandler struct {
	service   service.OptionCategoryService
	validator *validator.Validate
}

func NewOptionCategoryHandler(s service.OptionCategoryService) *OptionCategoryHandler {
	return &OptionCategoryHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *OptionCategoryHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateOptionCategoryInput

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
		case errors.Is(err, model.ErrOptionCategoryAlreadyExists):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *OptionCategoryHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	if err := h.validator.Var(id, "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Delete(id); err != nil {
		switch {
		case errors.Is(err, model.ErrOptionCategoryNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		case errors.Is(err, model.ErrOptionCategoryInUse):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *OptionCategoryHandler) FindAll(w http.ResponseWriter, r *http.Request) {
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
