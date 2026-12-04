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
	"github.com/google/uuid"
)

type ProductHandler struct {
	service   service.ProductService
	validator *validator.Validate
}

func NewProductHandler(s service.ProductService) *ProductHandler {
	return &ProductHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *ProductHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateProductInput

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
		case errors.Is(err, model.ErrOptionNotFound),
			errors.Is(err, model.ErrOptionRepeatedInProduct):
			respondWithError(w, http.StatusBadRequest, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *ProductHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	v := validator.New()
	if err := v.Var(id, "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Delete(id); err != nil {
		switch {
		case errors.Is(err, model.ErrProductNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *ProductHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	var input dto.UpdateProductInput

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Update(id, input); err != nil {
		switch {
		case errors.Is(err, model.ErrProductNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		case errors.Is(err, model.ErrOptionNotFound),
			errors.Is(err, model.ErrOptionRepeatedInProduct):
			respondWithError(w, http.StatusBadRequest, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *ProductHandler) List(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()

	products, err := h.service.List(model.ProductFilters{
		Name:       query.Get("name"),
		CategoryID: query.Get("category_id"),
	})

	if err != nil {
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
		return
	}

	respondWithJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Data:    products,
		Message: "ok",
	})
}
