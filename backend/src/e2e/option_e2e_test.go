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
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func TestOption_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	optionCategoryRepository := repository.NewOptionCategoryRepository(db)
	optionRepository := repository.NewOptionRepository(db)
	productRepository := repository.NewProductRepository(db)
	categoryRepository := repository.NewCategoryRepository(db)

	optionHandler := handler.NewOptionHandler(service.NewOptionService(optionRepository, optionCategoryRepository))
	productHandler := handler.NewProductHandler(service.NewProductService(productRepository, categoryRepository, optionRepository))
	orderHandler := handler.NewOrderHandler(service.NewOrderService(
		repository.NewOrderRepository(db),
		productRepository,
		repository.NewTableRepository(db),
		repository.NewCommandRepository(db),
	))

	r := chi.NewRouter()
	r.Post("/api/option", optionHandler.Create)
	r.Put("/api/option/{id}", optionHandler.Update)
	r.Delete("/api/option/{id}", optionHandler.Delete)
	r.Get("/api/option/list", optionHandler.List)
	r.Get("/api/product/list", productHandler.List)
	r.Post("/api/order", orderHandler.Create)

	bordas := seedOptionCategory(t, db, "Bordas")
	ponto := seedOptionCategory(t, db, "Ponto")

	cheddar := seedOption(t, db, bordas.ID, "Borda de cheddar", 800)
	catupiry := seedOption(t, db, bordas.ID, "Borda de catupiry", 800)

	calabresa := seedProduct(t, db, "Pizza calabresa", 4500,
		seedGroup("Bordas", "UNICO", 0, 1, cheddar, catupiry),
	)
	frango := seedProduct(t, db, "Pizza frango", 4800,
		seedGroup("Bordas", "UNICO", 0, 1, cheddar),
	)

	listOptions := func(t *testing.T, query string) []dto.OptionOutput {
		t.Helper()
		res := executeRequest(r, http.MethodGet, "/api/option/list"+query, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.OptionOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		return body.Data
	}

	productOptionPrice := func(t *testing.T, productID, optionID uuid.UUID) uint {
		t.Helper()
		res := executeRequest(r, http.MethodGet, "/api/product/list", nil)

		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		for _, p := range body.Data {
			if p.ID != productID {
				continue
			}
			for _, g := range p.Modifiers {
				for _, op := range g.Options {
					if op.ID == optionID {
						return op.Price
					}
				}
			}
		}

		t.Fatalf("option %s not found in product %s", optionID, productID)
		return 0
	}

	t.Run("should create a free option", func(t *testing.T) {
		input := dto.CreateOptionInput{Name: "Mal passado", Price: 0, CategoryID: ponto.ID}

		res := executeRequest(r, http.MethodPost, "/api/option", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var body struct {
			Data dto.OptionOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.NotEqual(t, uuid.Nil, body.Data.ID)
		assert.Equal(t, uint(0), body.Data.Price)
		assert.Equal(t, "Ponto", body.Data.CategoryName)
		assert.Len(t, body.Data.Usage, 0)
	})

	t.Run("should fail to create an option without category", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/option", dto.CreateOptionInput{Name: "Sem categoria", Price: 100})
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create an option with a non-existent category", func(t *testing.T) {
		input := dto.CreateOptionInput{Name: "Categoria fantasma", Price: 100, CategoryID: uuid.New()}

		res := executeRequest(r, http.MethodPost, "/api/option", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create an option without name", func(t *testing.T) {
		res := executeRequest(r, http.MethodPost, "/api/option", dto.CreateOptionInput{Price: 100, CategoryID: bordas.ID})
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail to create an option with a name already used in the category", func(t *testing.T) {
		input := dto.CreateOptionInput{Name: "Borda de cheddar", Price: 900, CategoryID: bordas.ID}

		res := executeRequest(r, http.MethodPost, "/api/option", input)
		assert.Equal(t, http.StatusConflict, res.Code)
	})

	t.Run("should create an option and add it at the end of the given groups", func(t *testing.T) {
		input := dto.CreateOptionInput{
			Name:       "Borda de chocolate",
			Price:      1000,
			CategoryID: bordas.ID,
			GroupIDs:   []uuid.UUID{calabresa.ModifiersGroups[0].ID, frango.ModifiersGroups[0].ID},
		}

		res := executeRequest(r, http.MethodPost, "/api/option", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var body struct {
			Data dto.OptionOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data.Usage, 2)

		var link model.ModifiersGroupOption
		db.First(&link, "modifiers_group_id = ? AND option_id = ?", calabresa.ModifiersGroups[0].ID, body.Data.ID)
		assert.Equal(t, uint(2), link.Position)

		assert.Equal(t, uint(1000), productOptionPrice(t, frango.ID, body.Data.ID))
	})

	t.Run("should not create the option when a group does not exist", func(t *testing.T) {
		input := dto.CreateOptionInput{
			Name:       "Borda de doce de leite",
			Price:      1000,
			CategoryID: bordas.ID,
			GroupIDs:   []uuid.UUID{uuid.New()},
		}

		res := executeRequest(r, http.MethodPost, "/api/option", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)

		var count int64
		db.Model(&model.Option{}).Where("name = ?", input.Name).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should list options with category and the products that use them", func(t *testing.T) {
		options := listOptions(t, fmt.Sprintf("?category_id=%s", bordas.ID))
		assert.Len(t, options, 3)

		var output dto.OptionOutput
		for _, op := range options {
			if op.ID == cheddar.ID {
				output = op
			}
		}

		assert.Equal(t, "Bordas", output.CategoryName)
		if assert.Len(t, output.Usage, 2) {
			assert.Equal(t, "Pizza calabresa", output.Usage[0].ProductName)
			assert.Equal(t, "Bordas", output.Usage[0].GroupName)
			assert.Equal(t, "Pizza frango", output.Usage[1].ProductName)
		}
	})

	t.Run("should filter options by name ignoring case", func(t *testing.T) {
		options := listOptions(t, "?name=CATUP")
		assert.Len(t, options, 1)
		assert.Equal(t, catupiry.ID, options[0].ID)
	})

	t.Run("should filter options ignoring accents, spaces and punctuation", func(t *testing.T) {
		options := listOptions(t, "?name=bordade+CATUPIRY")
		assert.Len(t, options, 1)
		assert.Equal(t, catupiry.ID, options[0].ID)

		options = listOptions(t, "?name=Mal-pássado")
		assert.Len(t, options, 1)
		assert.Equal(t, "Mal passado", options[0].Name)
	})

	t.Run("should update the option price in every product that uses it", func(t *testing.T) {
		// Pedido fechado antes da mudança guarda o preço antigo.
		operator := seedOperator(t, db, "option_price")
		res := executeRequestWithClaims(r, http.MethodPost, "/api/order", dto.CreateOrderInput{
			Type:     "BALCAO",
			Priority: "NORMAL",
			Products: []*dto.OrderProductInput{{
				ID:      calabresa.ID,
				Amount:  1,
				Options: []*dto.OrderModifiersOptions{{ID: cheddar.ID}},
			}},
		}, operator.ID)
		assert.Equal(t, http.StatusCreated, res.Code)

		input := dto.UpdateOptionInput{Name: "Borda de cheddar", Price: 1000, CategoryID: bordas.ID}
		res = executeRequest(r, http.MethodPut, fmt.Sprintf("/api/option/%s", cheddar.ID), input)
		assert.Equal(t, http.StatusNoContent, res.Code)

		assert.Equal(t, uint(1000), productOptionPrice(t, calabresa.ID, cheddar.ID))
		assert.Equal(t, uint(1000), productOptionPrice(t, frango.ID, cheddar.ID))

		var itemOption model.OrderItemOption
		db.First(&itemOption, "option_id = ?", cheddar.ID)
		assert.Equal(t, uint(800), itemOption.Price)
	})

	t.Run("should allow changing the price to zero", func(t *testing.T) {
		input := dto.UpdateOptionInput{Name: "Borda de catupiry", Price: 0, CategoryID: bordas.ID}

		res := executeRequest(r, http.MethodPut, fmt.Sprintf("/api/option/%s", catupiry.ID), input)
		assert.Equal(t, http.StatusNoContent, res.Code)
		assert.Equal(t, uint(0), productOptionPrice(t, calabresa.ID, catupiry.ID))
	})

	t.Run("should fail to update a non-existent option", func(t *testing.T) {
		input := dto.UpdateOptionInput{Name: "Fantasma", Price: 100, CategoryID: bordas.ID}

		res := executeRequest(r, http.MethodPut, "/api/option/00000000-0000-0000-0000-000000000000", input)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to update an option to a name already used in the category", func(t *testing.T) {
		input := dto.UpdateOptionInput{Name: "Borda de cheddar", Price: 100, CategoryID: bordas.ID}

		res := executeRequest(r, http.MethodPut, fmt.Sprintf("/api/option/%s", catupiry.ID), input)
		assert.Equal(t, http.StatusConflict, res.Code)
	})

	t.Run("should fail to delete an option used by a product", func(t *testing.T) {
		res := executeRequest(r, http.MethodDelete, fmt.Sprintf("/api/option/%s", cheddar.ID), nil)
		assert.Equal(t, http.StatusConflict, res.Code)

		var count int64
		db.Model(&model.Option{}).Where("id = ?", cheddar.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should delete an option no product uses", func(t *testing.T) {
		option := seedOption(t, db, ponto.ID, "Bem passado", 0)

		res := executeRequest(r, http.MethodDelete, fmt.Sprintf("/api/option/%s", option.ID), nil)
		assert.Equal(t, http.StatusNoContent, res.Code)
	})

	t.Run("should fail to delete a non-existent option", func(t *testing.T) {
		res := executeRequest(r, http.MethodDelete, "/api/option/00000000-0000-0000-0000-000000000000", nil)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail to delete an option with invalid uuid", func(t *testing.T) {
		res := executeRequest(r, http.MethodDelete, "/api/option/invalid-uuid", nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})
}
