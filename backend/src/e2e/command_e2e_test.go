package e2e_test

import (
	"encoding/json"
	"flash-pdv/src/dto"
	"flash-pdv/src/handler"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"flash-pdv/src/service"
	"fmt"
	"net/http"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/stretchr/testify/assert"
)

func TestCommand_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewCommandRepository(db)
	svc := service.NewCommandService(repo, repository.NewOrderRepository(db))

	commandHandler := handler.NewCommandHandler(svc)

	r := chi.NewRouter()
	r.Post("/api/command", commandHandler.Create)
	r.Post("/api/command/batch", commandHandler.CreateBatch)
	r.Delete("/api/command/{id}", commandHandler.Delete)
	r.Get("/api/command", commandHandler.FindAll)
	r.Get("/api/command/{number}", commandHandler.GetCommandByNumber)

	t.Run("should create a command successfully", func(t *testing.T) {
		input := dto.CreateCommandInput{
			Number: 1,
		}

		res := executeRequest(r, http.MethodPost, "/api/command", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var count int64
		db.Model(&model.Command{}).Where("number = ?", input.Number).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when number is missing", func(t *testing.T) {
		input := dto.CreateCommandInput{}

		res := executeRequest(r, http.MethodPost, "/api/command", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when already exists a command with the same number", func(t *testing.T) {
		input := &model.Command{Number: 2}
		db.Create(input)

		res := executeRequest(r, http.MethodPost, "/api/command", input)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Command{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should create a batch of commands successfully", func(t *testing.T) {
		input := dto.CreateCommandsBatchInput{
			Numbers: []uint{100, 101, 102},
		}

		res := executeRequest(r, http.MethodPost, "/api/command/batch", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var count int64
		db.Model(&model.Command{}).Where("number IN ?", input.Numbers).Count(&count)
		assert.Equal(t, int64(3), count)
	})

	t.Run("should fail batch creation when numbers is empty", func(t *testing.T) {
		input := dto.CreateCommandsBatchInput{}

		res := executeRequest(r, http.MethodPost, "/api/command/batch", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail the whole batch when a number already exists", func(t *testing.T) {
		existing := &model.Command{Number: 200}
		db.Create(existing)

		input := dto.CreateCommandsBatchInput{
			Numbers: []uint{200, 201, 202},
		}

		res := executeRequest(r, http.MethodPost, "/api/command/batch", input)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Command{}).Where("number IN ?", []uint{201, 202}).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should delete a command successfully", func(t *testing.T) {
		input := &model.Command{Number: 3}

		db.Create(input)
		url := fmt.Sprintf("/api/command/%s", input.ID)

		res := executeRequest(r, http.MethodDelete, url, input)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var count int64
		db.Model(&model.Command{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should fail when delete a command with non-existent uuid", func(t *testing.T) {
		input := &model.Command{
			Number: 5,
		}

		db.Create(input)
		fakeUUID := "00000000-0000-0000-0000-000000000000"
		url := fmt.Sprintf("/api/command/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		var count int64
		db.Model(&model.Command{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when delete a command with an active order", func(t *testing.T) {
		command := &model.Command{Number: 40}
		assert.NoError(t, db.Create(command).Error)

		operator := seedOperator(t, db, "command_active")
		number := command.Number
		order := &model.Order{
			Type:          "COMANDA",
			Status:        "EM_PREPARO",
			CommandNumber: &number,
			OperatorID:    &operator.ID,
		}
		assert.NoError(t, db.Create(order).Error)

		url := fmt.Sprintf("/api/command/%s", command.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Command{}).Where("id = ?", command.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should delete a command whose orders are all closed", func(t *testing.T) {
		command := &model.Command{Number: 41}
		assert.NoError(t, db.Create(command).Error)

		operator := seedOperator(t, db, "command_closed")
		number := command.Number
		order := &model.Order{
			Type:          "COMANDA",
			Status:        "FINALIZADO",
			CommandNumber: &number,
			OperatorID:    &operator.ID,
		}
		assert.NoError(t, db.Create(order).Error)

		url := fmt.Sprintf("/api/command/%s", command.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNoContent, res.Code)
	})

	t.Run("should fail when delete a command with invalid uuid", func(t *testing.T) {
		fakeUUID := "invalid-uuid-format"
		url := fmt.Sprintf("/api/command/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should return a list of all commands", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/command", nil)
		assert.Equal(t, http.StatusOK, res.Code)
		assert.Contains(t, res.Header().Get("Content-Type"), "application/json")

		var response struct {
			Success bool                `json:"success"`
			Data    []dto.CommandOutput `json:"data"`
			Message string              `json:"message"`
		}

		err := json.Unmarshal(res.Body.Bytes(), &response)

		assert.NoError(t, err)
		assert.True(t, response.Success)
		assert.NotNil(t, response.Data)
	})

	t.Run("should return a command successfully", func(t *testing.T) {
		input := &model.Command{Number: 10}
		db.Create(input)

		url := fmt.Sprintf("/api/command/%d", input.Number)
		res := executeRequest(r, http.MethodGet, url, nil)

		assert.Equal(t, http.StatusOK, res.Code)

		var response struct {
			Success bool              `json:"success"`
			Data    dto.CommandOutput `json:"data"`
			Message string            `json:"message"`
		}

		err := json.Unmarshal(res.Body.Bytes(), &response)

		assert.NoError(t, err)
		assert.True(t, response.Success)
		assert.NotNil(t, response.Data)
	})

	t.Run("should fail returning a non-existing command", func(t *testing.T) {
		input := &model.Command{Number: 10}
		db.Create(input)

		url := fmt.Sprintf("/api/command/%d", 50)
		res := executeRequest(r, http.MethodGet, url, nil)

		assert.Equal(t, http.StatusNotFound, res.Code)
	})
}
