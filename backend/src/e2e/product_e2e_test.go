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

func TestProduct_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	categoryRepository := repository.NewCategoryRepository(db)

	productRepository := repository.NewProductRepository(db)
	productService := service.NewProductService(productRepository, categoryRepository)

	productHandler := handler.NewProductHandler(productService)

	r := chi.NewRouter()
	r.Post("/api/product", productHandler.Create)
	r.Put("/api/product/{id}", productHandler.Update)
	r.Delete("/api/product/{id}", productHandler.Delete)
	r.Get("/api/product/list", productHandler.List)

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
				Options: []*dto.Options{{
					Name:  "Borda de queijo catupiri",
					Price: 200,
				},
					{
						Name:  "Borda de queijo gorgonzola",
						Price: 200,
					},
				},
			},
			},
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
			Modifiers: []*dto.CreateModifiersGroupInput{
				{
					Type:          "MULTIPLO",
					MinSelections: 1,
					MaxSelections: 3,
					Options: []*dto.Options{
						{
							Name:  "Borda de queijo catupiri",
							Price: 200,
						},
						{
							Name:  "Borda de queijo gorgonzola",
							Price: 200,
						},
					},
				},
			},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when modifiers.type is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{
				{
					Name:          "Acompanhamentos",
					MinSelections: 1,
					MaxSelections: 3,
					Options: []*dto.Options{
						{
							Name:  "Borda de queijo catupiri",
							Price: 200,
						},
						{
							Name:  "Borda de queijo gorgonzola",
							Price: 200,
						},
					},
				},
			},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when modifiers.options is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{
				{
					Name:          "Acompanhamentos",
					MinSelections: 1,
					MaxSelections: 3,
				},
			},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when modifiers.options.price is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Modifiers: []*dto.CreateModifiersGroupInput{
				{
					Name:          "Acompanhamentos",
					MinSelections: 1,
					MaxSelections: 3,
					Options: []*dto.Options{
						{
							Name: "Borda de queijo catupiri",
						},
						{
							Name:  "Borda de queijo gorgonzola",
							Price: 200,
						},
					},
				},
			},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should delete product successfully", func(t *testing.T) {
		option := &model.Option{
			Price: 300,
			Name:  "Paçoquinha",
		}

		db.Create(option)

		modifier := &model.ModifiersGroup{
			Name:          "Acompanhamentos",
			Type:          "MULTIPLO",
			MinSelections: 0,
			MaxSelections: 3,
			Options: []model.Option{
				*option,
			},
		}

		db.Create(modifier)

		product := &model.Product{
			Name:        "Creme de Açai",
			Description: "Creme de açai 500gm",
			Price:       900,
			ModifiersGroups: []model.ModifiersGroup{
				*modifier,
			},
		}

		db.Create(product)

		url := fmt.Sprintf("/api/product/%s", product.ID)
		res := executeRequest(r, http.MethodDelete, url, nil)

		assert.Equal(t, http.StatusNoContent, res.Code)

		var count int64
		db.Model(&model.Product{}).Where("id = ?", product.ID).Count(&count)
		assert.Equal(t, int64(0), count)

		var modifierCount int64
		db.Model(&model.ModifiersGroup{}).Where("id = ?", modifier.ID).Count(&modifierCount)
		assert.Equal(t, int64(0), modifierCount)

		var optionCount int64
		db.Model(&model.Option{}).Where("id = ?", option.ID).Count(&optionCount)
		assert.Equal(t, int64(0), optionCount)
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

	burger := &model.Product{
		Name:        "Hambúrguer artesanal",
		Description: "Pão brioche, blend 180g e cheddar",
		Price:       3500,
		ModifiersGroups: []model.ModifiersGroup{{
			Name:          "Ponto da carne",
			Type:          "UNICO",
			MinSelections: 1,
			MaxSelections: 1,
			Options: []model.Option{
				{Name: "Mal passado", Price: 0},
				{Name: "Ao ponto", Price: 0},
			},
		}},
	}
	db.Create(burger)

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

	t.Run("should keep min and max selections distinct when listing products", func(t *testing.T) {
		product := &model.Product{
			Name:        "Açaí no copo",
			Description: "Açaí 300ml",
			Price:       1800,
			ModifiersGroups: []model.ModifiersGroup{{
				Name:          "Complementos",
				Type:          "MULTIPLO",
				MinSelections: 0,
				MaxSelections: 4,
				Options: []model.Option{
					{Name: "Granola", Price: 200},
				},
			}},
		}
		db.Create(product)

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
				Options: []*dto.Options{
					{Name: "Gelo", Price: 50},
					{Name: "Hortelã", Price: 100},
				},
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

		var optionCount int64
		db.Model(&model.Option{}).Where("modifiers_group_id = ?", oldGroupID).Count(&optionCount)
		assert.Equal(t, int64(0), optionCount)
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
