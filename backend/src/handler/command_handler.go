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

type CommandHandler struct {
	service   service.CommandService
	validator *validator.Validate
}

func NewCommandHandler(s service.CommandService) *CommandHandler {
	return &CommandHandler{
		service:   s,
		validator: validator.New(),
	}
}

func (h *CommandHandler) Create(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateCommandInput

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
		case errors.Is(err, model.ErrCommandAlreadyExists):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *CommandHandler) CreateBatch(w http.ResponseWriter, r *http.Request) {
	var input dto.CreateCommandsBatchInput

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
		case errors.Is(err, model.ErrCommandAlreadyExists):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusCreated)
}

func (h *CommandHandler) Delete(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")

	v := validator.New()
	if err := v.Var(id, "required,uuid"); err != nil {
		respondWithError(w, http.StatusBadRequest, err.Error(), nil)
		return
	}

	if err := h.service.Delete(id); err != nil {
		switch {
		case errors.Is(err, model.ErrCommandNotFound):
			respondWithError(w, http.StatusNotFound, err.Error(), nil)
			return
		case errors.Is(err, model.ErrCommandHasActiveOrder):
			respondWithError(w, http.StatusConflict, err.Error(), nil)
			return
		default:
			respondWithError(w, http.StatusInternalServerError, err.Error(), nil)
			return
		}
	}

	w.WriteHeader(http.StatusNoContent)
}

func (h *CommandHandler) FindAll(w http.ResponseWriter, r *http.Request) {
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

func (h *CommandHandler) GetCommandByNumber(w http.ResponseWriter, r *http.Request) {
	rawNumber := chi.URLParam(r, "number")
	commandNumber, err := strconv.ParseUint(rawNumber, 10, 64)

	if err != nil {
		respondWithError(w, http.StatusBadRequest, "invalid command's number", nil)
		return
	}

	fmt.Println(commandNumber)

	command, err := h.service.GetCommandByNumber(uint(commandNumber))
	if err != nil {
		switch {
		case errors.Is(err, model.ErrCommandNotFound):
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
		Data:    command})
}
