package handler

import (
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strconv"

	"flash-pdv/src/dto"
	"flash-pdv/src/model"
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
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Create(input); err != nil {
		switch {
		case errors.Is(err, model.ErrTableAlreadyExists):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *TableHandler) CreateBatch(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateTablesBatchInput

	if err := json.NewDecoder(r.Body).Decode(&input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.validator.Struct(input); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.CreateBatch(input); err != nil {
		switch {
		case errors.Is(err, model.ErrTableAlreadyExists):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *TableHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	v := validator.New()
	if err := v.Var(id, "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Delete(id); err != nil {
		switch {
		case errors.Is(err, model.ErrTableNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		case errors.Is(err, model.ErrTableHasActiveOrder):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *TableHandler) FindAll(w http.ResponseWriter, r *http.Request) {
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

// func (h *TableHandler) FindActiveOrder(w http.ResponseWriter, r *http.Request) {
// 	rawNumber := chi.URLParam(r, "number")

// 	number, err := strconv.ParseUint(rawNumber, 10, 64)
// 	if err != nil {
// 		respondWithError(w, http.StatusBadRequest, "invalid table's number", nil)
// 		return
// 	}

// 	data, err := h.orderService.List(model.OrderFilters{TableNumber: uint(number), Status: "ABERTO"})
// 	if err != nil {
// 		respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
// 		return
// 	}

// 	if len(data) == 0 {
// 		respondWithError(w, http.StatusNotFound, "no active order found for this table", nil)
// 		return
// 	}

// 	respondWithJSON(w, http.StatusOK, APIResponse{
// 		Success: true,
// 		Message: "ok",
// 		Data:    data[0],
// 	})
// }

func (h *TableHandler) GetTableByNumber(w http.ResponseWriter, r *http.Request) {
	rawNumber := chi.URLParam(r, "number")
	tableNumber, err := strconv.ParseUint(rawNumber, 10, 64)

	if err != nil {
		respondWithError(w, http.StatusBadRequest, "invalid table's number", nil)
		return
	}

	fmt.Println(tableNumber)

	table, err := h.service.GetTableByNumber(uint(tableNumber))
	if err != nil {
		switch {
		case errors.Is(err, model.ErrTableNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	respondWithJSON(w, http.StatusOK, APIResponse{
		Success: true,
		Message: "ok",
		Data:    table})
}
