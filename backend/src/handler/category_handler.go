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

type CategoryHandler struct {
	service   service.CategoryService
	validator *validator.Validate
}

func NewCategoryHandler(s service.CategoryService) *CategoryHandler {
	return &CategoryHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *CategoryHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateCategoryInput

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
		case errors.Is(err, model.ErrCategoryAlreadyExists):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *CategoryHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	v := validator.New()
	if err := v.Var(id, "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Delete(id); err != nil {
		switch {
		case errors.Is(err, model.ErrCategoryNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

// func (h *CategoryHandler) FindAll(w http.ResponseWriter, r *http.Request) {
// 	data, err := h.service.FindAll()

// 	if err != nil {
// 		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
// 		return
// 	}

// 	respondWithJSON(w, http.StatusOK, APIResponse{
// 		Success: true,
// 		Message: "ok",
// 		Data:    data,
// 	})
// }
