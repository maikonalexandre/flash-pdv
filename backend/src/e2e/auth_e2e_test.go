package e2e_test

import (
	"encoding/json"
	"flash-pdv/src/dto"
	"flash-pdv/src/handler"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"flash-pdv/src/service"
	"flash-pdv/src/utils"
	"net/http"
	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/stretchr/testify/assert"
)

func TestAuth_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	repo := repository.NewOperatorRepository(db)
	svc := service.NewAuthService(repo)
	authHandler := handler.NewAuthHandler(svc)

	r := chi.NewRouter()
	r.Post("/api/auth/login", authHandler.Login)

	t.Run("should login successfully", func(t *testing.T) {
		hashedPin, err := utils.HashPin("0000")

		if err != nil {
			t.Fatalf("error while generating a hashed pin")
		}

		input := &model.Operator{
			Name:  "Jhon doe",
			Login: "jhon",
			Pin:   hashedPin,
		}

		db.Create(input)

		body := dto.LoginInput{
			Login: input.Login,
			Pin:   "0000",
		}

		res := executeRequest(r, http.MethodPost, "/api/auth/login", body)
		assert.Equal(t, http.StatusOK, res.Code)

		var response struct {
			Success bool            `json:"success"`
			Data    dto.LoginOutput `json:"data"`
			Message string          `json:"message"`
		}

		err = json.Unmarshal(res.Body.Bytes(), &response)

		assert.NoError(t, err)
		assert.True(t, response.Success)
		assert.NotNil(t, response.Data)
	})

	t.Run("should fail when login is missing", func(t *testing.T) {
		input := dto.LoginInput{Pin: "0000"}

		res := executeRequest(r, http.MethodPost, "/api/auth/login", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when pin is missing", func(t *testing.T) {
		body := dto.LoginInput{Login: "pinmissing"}

		res := executeRequest(r, http.MethodPost, "/api/auth/login", body)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when pin size is different of 4", func(t *testing.T) {
		body := dto.LoginInput{Login: "pinsizewrong", Pin: "pinsizewrong"}

		res := executeRequest(r, http.MethodPost, "/api/auth/login", body)
		assert.Equal(t, http.StatusBadRequest, res.Code)

		body = dto.LoginInput{Login: "pinsizewrong", Pin: "pin"}

		res = executeRequest(r, http.MethodPost, "/api/auth/login", body)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when login is wrong", func(t *testing.T) {
		hashedPin, err := utils.HashPin("0000")

		if err != nil {
			t.Fatalf("error while generating a hashed pin")
		}

		input := &model.Operator{
			Name:  "Wrong Login",
			Login: "wronglogin",
			Pin:   hashedPin,
		}

		db.Create(input)

		body := dto.LoginInput{
			Login: "wronggggggggg",
			Pin:   "0000",
		}

		res := executeRequest(r, http.MethodPost, "/api/auth/login", body)
		assert.Equal(t, http.StatusUnauthorized, res.Code)
	})

	t.Run("should fail when pin is wrong", func(t *testing.T) {
		hashedPin, err := utils.HashPin("0000")

		if err != nil {
			t.Fatalf("error while generating a hashed pin")
		}

		input := &model.Operator{
			Name:  "Wrong Pin",
			Login: "wrongpin",
			Pin:   hashedPin,
		}

		db.Create(input)

		body := dto.LoginInput{
			Login: input.Login,
			Pin:   "2222",
		}

		res := executeRequest(r, http.MethodPost, "/api/auth/login", body)
		assert.Equal(t, http.StatusUnauthorized, res.Code)
	})
}
