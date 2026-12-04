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

type OptionHandler struct {
	service   service.OptionService
	validator *validator.Validate
}

func NewOptionHandler(s service.OptionService) *OptionHandler {
	return &OptionHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *OptionHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateOptionInput

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	option, err := h.service.Create(input)
	if err != nil {
		respondWithOptionError(w, err)
		return
	}

	respondWithJSON(w, http.StatusCreated, APIResponse{
		Success: true,
		Message: "ok",
		Data:    option,
	})
}

func (h *OptionHandler) Update(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	var input dto.UpdateOptionInput

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Update(id, input); err != nil {
		respondWithOptionError(w, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *OptionHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id, err := uuid.Parse(chi.URLParam(r, "id"))
	if err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Delete(id); err != nil {
		respondWithOptionError(w, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *OptionHandler) List(w http.ResponseWriter, r *http.Request) {
	query := r.URL.Query()

	options, err := h.service.List(model.OptionFilters{
		Name:             query.Get("name"),
		OptionCategoryID: query.Get("category_id"),
	})
	if err != nil {
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
		return
	}

	respondWithJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "ok",
		Data:    options,
	})
}

func respondWithOptionError(w http.ResponseWriter, err error) {
	switch {
	case errors.Is(err, model.ErrOptionNotFound):
		respondWithError(w, http.StatusNotFound, err.Error(), nil)
	case errors.Is(err, model.ErrOptionCategoryNotFound),
		errors.Is(err, model.ErrModifiersGroupNotFound):
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
	case errors.Is(err, model.ErrOptionAlreadyExists),
		errors.Is(err, model.ErrOptionInUse):
		respondWithError(w, http.StatusConflict, err.Error(), nil)
	default:
		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
	}
}
