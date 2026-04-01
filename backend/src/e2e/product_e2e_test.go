package e2e_test

import (
	"flash-pdv/src/decorator"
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

func TestProduct_E2E(t *testing.T) {
	db, cleanup := setupTestDB(t)
	defer cleanup()

	uow := repository.NewUnitOfWork(db)

	modifiersGroupRepository := repository.NewModifiersGroupRepository(db)
	optionRepository := repository.NewOptionRepository(db)

	productRepository := repository.NewProductRepository(db)
	pureProductService := service.NewProductService(productRepository, modifiersGroupRepository, optionRepository)
	productService := decorator.NewProductTransactionDecorator(pureProductService, uow)

	productHandler := handler.NewProductHandler(productService)

	r := chi.NewRouter()
	r.Post("/api/product", productHandler.Create)
	r.Delete("/api/product/{id}", productHandler.Delete)

	t.Run("should create a product successfully", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Category:    "ALIMENTOS",
			Modifiers: []*dto.CreateModifiersGroupInput{
				&dto.CreateModifiersGroupInput{
					Name:          "Acompanhamentos",
					Type:          "MULTIPLO",
					MinSelections: 1,
					MaxSelections: 3,
					Options: []*dto.Options{
						&dto.Options{
							Name:  "Borda de queijo catupiri",
							Price: 200,
						},
						&dto.Options{
							Name:  "Borda de queijo gorgonzola",
							Price: 200,
						},
					},
				},
			},
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusCreated, res.Code)

		var count int64
		db.Model(&model.Product{}).Where("name = ?", input.Name).Count(&count)
		assert.Equal(t, int64(1), count)
	})

	t.Run("should fail when name is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Category:    "ALIMENTOS",
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when description is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:     "Pizza americana",
			Price:    900,
			Category: "ALIMENTOS",
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when price is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Descrição",
			Category:    "ALIMENTOS",
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when category is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Descrição",
			Category:    "ALIMENTOS",
		}

		res := executeRequest(r, http.MethodPost, "/api/product", input)
		assert.Equal(t, http.StatusBadRequest, res.Code)
	})

	t.Run("should fail when modifiers.name is missing", func(t *testing.T) {
		input := dto.CreateProductInput{
			Name:        "Pizza americana",
			Description: "Molho, Tomate, Frango, Calabresa e Batata palha",
			Price:       900,
			Category:    "ALIMENTOS",
			Modifiers: []*dto.CreateModifiersGroupInput{
				&dto.CreateModifiersGroupInput{
					Type:          "MULTIPLO",
					MinSelections: 1,
					MaxSelections: 3,
					Options: []*dto.Options{
						&dto.Options{
							Name:  "Borda de queijo catupiri",
							Price: 200,
						},
						&dto.Options{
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
			Category:    "ALIMENTOS",
			Modifiers: []*dto.CreateModifiersGroupInput{
				&dto.CreateModifiersGroupInput{
					Name:          "Acompanhamentos",
					MinSelections: 1,
					MaxSelections: 3,
					Options: []*dto.Options{
						&dto.Options{
							Name:  "Borda de queijo catupiri",
							Price: 200,
						},
						&dto.Options{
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
			Category:    "ALIMENTOS",
			Modifiers: []*dto.CreateModifiersGroupInput{
				&dto.CreateModifiersGroupInput{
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
			Category:    "ALIMENTOS",
			Modifiers: []*dto.CreateModifiersGroupInput{
				&dto.CreateModifiersGroupInput{
					Name:          "Acompanhamentos",
					MinSelections: 1,
					MaxSelections: 3,
					Options: []*dto.Options{
						&dto.Options{
							Name: "Borda de queijo catupiri",
						},
						&dto.Options{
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

		category := "BEBIDAS"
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
			Category:    &category,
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
		db.Model(&model.ModifiersGroup{}).Where("id = ?", option.ID).Count(&optionCount)
		assert.Equal(t, int64(0), optionCount)
	})

	t.Run("should fail when delete a product with non-existent uuid", func(t *testing.T) {
		category := "ALIMENTOS"
		input := &model.Product{
			Name:        "Pizza americana",
			Description: "Descrição",
			Category:    &category,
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

}
