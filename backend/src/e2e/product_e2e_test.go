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
	"net/url"

	"testing"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/stretchr/testify/assert"
)

func TestProduct_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	categoryRepository := repository.NewCategoryRepository(db)
	optionRepository := repository.NewOptionRepository(db)

	productRepository := repository.NewProductRepository(db)
	productService := service.NewProductService(productRepository, categoryRepository, optionRepository)

	productHandler := handler.NewProductHandler(productService)

	r := chi.NewRouter()
	r.Post("/api/product", productHandler.Create)
	r.Put("/api/product/{id}", productHandler.Update)
	r.Delete("/api/product/{id}", productHandler.Delete)
	r.Get("/api/product/list", productHandler.List)

	bordas := seedOptionCategory(t, db, "Bordas").ID
	cheddar := seedOption(t, db, bordas, "Borda de queijo cheddar", 200)
	catupiry := seedOption(t, db, bordas, "Borda de queijo catupiry", 200)
	gorgonzola := seedOption(t, db, bordas, "Borda de queijo gorgonzola", 300)

	t.Run("should create a product successfully", func(t *testing.T) {
		category := &model.Category{Name: "ALIMENTOS"}
		db.Create(category)

		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			CategoryIDs: []uuid.UUID{category.ID},
			Modifiers: []*dto.CreateModifiersGroupInput{{
				Name:          "Acompanhamentos",
				Type:          "MULTIPLO",
				MinSelections: 1,
				MaxSelections: 3,
				OptionIDs:     []uuid.UUID{catupiry.ID, gorgonzola.ID},
			}},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var product model.Product
		err := db.Preload("Categories").
			Preload("ModifiersGroups.Options").
			Where("name = ?", input.Name).
			First(&product).Error

		assert.NoError(t, err)
		assert.Len(t, product.Categories, 1)
		assert.Len(t, product.ModifiersGroups, 1)
		assert.Len(t, product.ModifiersGroups[0].Options, 2)
	})

	t.Run("should fail when name is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when description is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:  "Pizza americana",
			Price: 900,
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when price is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Descrição",
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when category is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Descrição",
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when modifiers.name is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{{
				Type:          "MULTIPLO",
				MinSelections: 1,
				MaxSelections: 3,
				OptionIDs:     []uuid.UUID{cheddar.ID},
			}},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when modifiers.type is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{{
				Name:          "Acompanhamentos",
				MinSelections: 1,
				MaxSelections: 3,
				OptionIDs:     []uuid.UUID{cheddar.ID},
			}},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when modifiers.option_ids is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{{
				Name:          "Acompanhamentos",
				Type:          "MULTIPLO",
				MinSelections: 1,
				MaxSelections: 3,
			}},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when an option does not exist", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza fantasma",
			Description: "Descrição",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{{
				Name:          "Bordas",
				Type:          "UNICO",
				MaxSelections: 1,
				OptionIDs:     []uuid.UUID{cheddar.ID, uuid.New()},
			}},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)

		var count int64
		db.Model(&model.Product{}).Where("name = ?", input.Name).Count(&count)
		assert.Equal(t, int64(0), count)
	})

	t.Run("should fail when the same option is in two groups of the product", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza repetida",
			Description: "Descrição",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{
				{Name: "Bordas", Type: "UNICO", MaxSelections: 1, OptionIDs: []uuid.UUID{cheddar.ID}},
				{Name: "Extras", Type: "UNICO", MaxSelections: 1, OptionIDs: []uuid.UUID{cheddar.ID}},
			},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should delete product successfully and keep the catalog options", func(t *testing.T) {
		pacoca := seedOption(t, db, bordas, "Paçoquinha", 300)
		product := seedProduct(t, db, "Creme de Açai", 900,
			seedGroup("Acompanhamentos", "MULTIPLO", 0, 3, pacoca),
		)
		groupID := product.ModifiersGroups[0].ID

		url := fmt.Sprintf("/api/product/%s", product.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)

		assert.Equal(t, http.StatusNoContent, res.Code)

		var count int64
		db.Model(&model.Product{}).Where("id = ?", product.ID).Count(&count)
		assert.Equal(t, int64(0), count)

		var modifierCount int64
		db.Model(&model.ModifiersGroup{}).Where("id = ?", groupID).Count(&modifierCount)
		assert.Equal(t, int64(0), modifierCount)

		var linkCount int64
		db.Model(&model.ModifiersGroupOption{}).Where("modifiers_group_id = ?", groupID).Count(&linkCount)
		assert.Equal(t, int64(0), linkCount)

		var optionCount int64
		db.Model(&model.Option{}).Where("id = ?", pacoca.ID).Count(&optionCount)
		assert.Equal(t, int64(1), optionCount)
	})

	t.Run("should fail when delete a product with non-existent uuid", func(t *testing.T) {
		input := &model.Product{
			Name:        "Pizza americana",
			Description: "Descrição",
		}

		db.Create(input)

		fakeUUID := "00000000-0000-0000-0000-000000000000"
		url := fmt.Sprintf("/api/product/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusNotFound, res.Code)

		var count int64
		db.Model(&model.Product{}).Where("id = ?", input.ID).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when delete a product with invalid uuid", func(t *testing.T) {
		fakeUUID := "invalid-uuid-format"
		url := fmt.Sprintf("/api/product/%s", fakeUUID)

		res := executeRequest(r, http.MethodDelete, url, nil)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	drinks := &model.Category{Name: "BEBIDAS"}
	db.Create(drinks)

	ponto := seedOptionCategory(t, db, "Ponto").ID
	malPassado := seedOption(t, db, ponto, "Mal passado", 0)
	aoPonto := seedOption(t, db, ponto, "Ao ponto", 0)

	burger := seedProduct(t, db, "Hambúrguer artesanal", 3500,
		seedGroup("Ponto da carne", "UNICO", 1, 1, malPassado, aoPonto),
	)
	burger.Description = "Pão brioche, blend 180g e cheddar"
	db.Model(burger).Update("description", burger.Description)

	juice := &model.Product{
		Name:        "Suco de laranja",
		Description: "Natural 500ml",
		Price:       900,
		Categories:  []model.Category{*drinks},
	}
	db.Omit("Categories.*").Create(juice)

	t.Run("should list products with modifiers and options", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/product/list", nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))

		var output dto.ProductOutput
		for _, p := range body.Data {
			if p.ID == burger.ID {
				output = p
			}
		}

		assert.Equal(t, "Hambúrguer artesanal", output.Name)
		assert.Equal(t, uint(3500), output.Price)
		assert.Len(t, output.Modifiers, 1)

		modifier := output.Modifiers[0]
		assert.Equal(t, "Ponto da carne", modifier.Name)
		assert.Equal(t, "UNICO", modifier.Type)
		assert.Equal(t, uint(1), modifier.MinSelections)
		assert.Equal(t, uint(1), modifier.MaxSelections)
		assert.Len(t, modifier.Options, 2)
	})

	t.Run("should list options in the order chosen for the group", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza ordenada",
			Description: "Descrição",
			Price:       4000,
			Modifiers: []*dto.CreateModifiersGroupInput{{
				Name:          "Bordas",
				Type:          "UNICO",
				MaxSelections: 1,
				OptionIDs:     []uuid.UUID{gorgonzola.ID, cheddar.ID, catupiry.ID},
			}},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		res = executeRequest(r, http.MethodGet, "/api/product/list?name=ordenada", nil)
		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 1)

		options := body.Data[0].Modifiers[0].Options
		if assert.Len(t, options, 3) {
			assert.Equal(t, gorgonzola.ID, options[0].ID)
			assert.Equal(t, cheddar.ID, options[1].ID)
			assert.Equal(t, catupiry.ID, options[2].ID)
			assert.Equal(t, uint(300), options[0].Price)
		}
	})

	t.Run("should keep min and max selections distinct when listing products", func(t *testing.T) {
		granola := seedOption(t, db, bordas, "Granola", 200)
		seedProduct(t, db, "Açaí no copo", 1800,
			seedGroup("Complementos", "MULTIPLO", 0, 4, granola),
		)

		res := executeRequest(r, http.MethodGet, "/api/product/list?name=copo", nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 1)

		modifier := body.Data[0].Modifiers[0]
		assert.Equal(t, uint(0), modifier.MinSelections)
		assert.Equal(t, uint(4), modifier.MaxSelections)
	})

	t.Run("should filter products by name ignoring case", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/product/list?name=HAMB", nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 1)
		assert.Equal(t, burger.ID, body.Data[0].ID)
	})

	t.Run("should filter products ignoring accents, spaces and punctuation", func(t *testing.T) {
		xBacon := seedProduct(t, db, "X-Bacon", 2990)

		for _, term := range []string{"xbacon", "X bacon", "x-bácon", "XBACON"} {
			res := executeRequest(r, http.MethodGet, "/api/product/list?name="+url.QueryEscape(term), nil)
			assert.Equal(t, http.StatusOK, res.Code)

			var body struct {
				Data []dto.ProductOutput `json:"data"`
			}
			assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
			if assert.Len(t, body.Data, 1, term) {
				assert.Equal(t, xBacon.ID, body.Data[0].ID, term)
			}
		}

		res := executeRequest(r, http.MethodGet, "/api/product/list?name=hamburguer", nil)
		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 1)
		assert.Equal(t, burger.ID, body.Data[0].ID)
	})

	t.Run("should filter products by category", func(t *testing.T) {
		url := fmt.Sprintf("/api/product/list?category_id=%s", drinks.ID)
		res := executeRequest(r, http.MethodGet, url, nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 1)
		assert.Equal(t, juice.ID, body.Data[0].ID)
	})

	t.Run("should return an empty list when no product matches the filter", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/product/list?name=inexistente", nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 0)
	})

	t.Run("should update product fields, categories and modifiers", func(t *testing.T) {
		food := &model.Category{Name: "LANCHES"}
		db.Create(food)

		gelo := seedOption(t, db, bordas, "Gelo", 50)
		hortela := seedOption(t, db, bordas, "Hortelã", 0)

		url := fmt.Sprintf("/api/product/%s", juice.ID)
		input := dto.UpdateProductInput{
			Name:        "Suco de laranja grande",
			Description: "Natural 700ml",
			Price:       1200,
			CategoryIDs: []uuid.UUID{food.ID},
			Modifiers: []*dto.CreateModifiersGroupInput{{
				Name:          "Adicionais",
				Type:          "MULTIPLO",
				MinSelections: 0,
				MaxSelections: 2,
				OptionIDs:     []uuid.UUID{gelo.ID, hortela.ID},
			}},
		}

		res := executeRequest(r, http.MethodPut, url, input)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var product model.Product
		err := db.Preload("Categories").
			Preload("ModifiersGroups.Options").
			First(&product, "id = ?", juice.ID).Error

		assert.NoError(t, err)
		assert.Equal(t, "Suco de laranja grande", product.Name)
		assert.Equal(t, "Natural 700ml", product.Description)
		assert.Equal(t, uint(1200), product.Price)
		assert.Equal(t, juice.Number, product.Number)
		assert.Len(t, product.Categories, 1)
		assert.Equal(t, food.ID, product.Categories[0].ID)
		assert.Len(t, product.ModifiersGroups, 1)
		assert.Len(t, product.ModifiersGroups[0].Options, 2)
	})

	t.Run("should return category ids when listing products", func(t *testing.T) {
		res := executeRequest(r, http.MethodGet, "/api/product/list?name=grande", nil)
		assert.Equal(t, http.StatusOK, res.Code)

		var body struct {
			Data []dto.ProductOutput `json:"data"`
		}
		assert.NoError(t, json.Unmarshal(res.Body.Bytes(), &body))
		assert.Len(t, body.Data, 1)
		assert.Len(t, body.Data[0].CategoryIDs, 1)
	})

	t.Run("should remove categories and modifiers left out of the update", func(t *testing.T) {
		url := fmt.Sprintf("/api/product/%s", burger.ID)
		oldGroupID := burger.ModifiersGroups[0].ID

		input := dto.UpdateProductInput{
			Name:        "Hambúrguer artesanal",
			Description: "Pão brioche, blend 180g e cheddar",
			Price:       3800,
		}

		res := executeRequest(r, http.MethodPut, url, input)
		assert.Equal(t, http.StatusNoContent, res.Code)

		var product model.Product
		err := db.Preload("Categories").
			Preload("ModifiersGroups").
			First(&product, "id = ?", burger.ID).Error

		assert.NoError(t, err)
		assert.Equal(t, uint(3800), product.Price)
		assert.Len(t, product.Categories, 0)
		assert.Len(t, product.ModifiersGroups, 0)

		var linkCount int64
		db.Model(&model.ModifiersGroupOption{}).Where("modifiers_group_id = ?", oldGroupID).Count(&linkCount)
		assert.Equal(t, int64(0), linkCount)

		var optionCount int64
		db.Model(&model.Option{}).Where("id IN ?", []uuid.UUID{malPassado.ID, aoPonto.ID}).Count(&optionCount)
		assert.Equal(t, int64(2), optionCount)
	})

	t.Run("should fail when update a product with non-existent uuid", func(t *testing.T) {
		input := dto.UpdateProductInput{
			Name:        "Pizza americana",
			Description: "Descrição",
			Price:       900,
		}

		url := "/api/product/00000000-0000-0000-0000-000000000000"
		res := executeRequest(r, http.MethodPut, url, input)
		assert.Equal(t, http.StatusNotFound, res.Code)
	})

	t.Run("should fail when update a product with invalid uuid", func(t *testing.T) {
		input := dto.UpdateProductInput{
			Name:        "Pizza americana",
			Description: "Descrição",
			Price:       900,
		}

		res := executeRequest(r, http.MethodPut, "/api/product/invalid-uuid-format", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when update a product without name", func(t *testing.T) {
		input := dto.UpdateProductInput{
			Description: "Descrição",
			Price:       900,
		}

		url := fmt.Sprintf("/api/product/%s", juice.ID)
		res := executeRequest(r, http.MethodPut, url, input)
		assert.Equal(t, http.StatusBadRequest, res.Code)

		var product model.Product
		db.First(&product, "id = ?", juice.ID)
		assert.Equal(t, "Suco de laranja grande", product.Name)
	})
}
