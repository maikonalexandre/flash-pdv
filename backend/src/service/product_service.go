package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"fmt"

	"github.com/google/uuid"
)

type ProductService interface {
	Create(input dto.CreateProductInput) error
	Delete(id string) error
	Update(id uuid.UUID, input dto.UpdateProductInput) error
	List(filters model.ProductFilters) ([]dto.ProductOutput, error)
}

type productService struct {
	repo         repository.ProductRepository
	categoryRepo repository.CategoryRepository
}

func NewProductService(repo repository.ProductRepository, categoryRepo repository.CategoryRepository) ProductService {
	return &productService{repo: repo, categoryRepo: categoryRepo}
}

func (s *productService) Create(input dto.CreateProductInput) error {
	var categories []model.Category

	if len(input.CategoryIDs) > 0 {
		fmt.Printf("Finding categories")
		response, err := s.categoryRepo.FindManyByIds(input.CategoryIDs)

		for _, r := range response {
			fmt.Printf("\ncategory %s", r.Name)
		}

		if err != nil {
			return err
		}

		categories = response
	}

	product := &model.Product{
		Name:            input.Name,
		Description:     input.Description,
		Price:           input.Price,
		Categories:      categories,
		ModifiersGroups: buildModifiersGroups(input.Modifiers),
	}

	// GORM persiste produto, grupos de modificadores e opções em uma única transação
	return s.repo.Create(product)
}

func (s *productService) Update(id uuid.UUID, input dto.UpdateProductInput) error {
	categories := []model.Category{}

	if len(input.CategoryIDs) > 0 {
		response, err := s.categoryRepo.FindManyByIds(input.CategoryIDs)
		if err != nil {
			return err
		}

		categories = response
	}

	product := &model.Product{
		Base:            model.Base{ID: id},
		Name:            input.Name,
		Description:     input.Description,
		Price:           input.Price,
		Categories:      categories,
		ModifiersGroups: buildModifiersGroups(input.Modifiers),
	}

	// O repositório substitui campos, categorias e grupos em uma única transação
	return s.repo.Update(product)
}

func buildModifiersGroups(input []*dto.CreateModifiersGroupInput) []model.ModifiersGroup {
	modifiersGroups := make([]model.ModifiersGroup, len(input))

	for i, m := range input {
		options := make([]model.Option, len(m.Options))

		for k, op := range m.Options {
			options[k] = model.Option{
				Name:  op.Name,
				Price: op.Price,
			}
		}

		modifiersGroups[i] = model.ModifiersGroup{
			Name:          m.Name,
			Type:          m.Type,
			MinSelections: m.MinSelections,
			MaxSelections: m.MaxSelections,
			Options:       options,
		}
	}

	return modifiersGroups
}

func (s *productService) Delete(id string) error {
	return s.repo.Delete(id)
}

func (s *productService) List(filters model.ProductFilters) ([]dto.ProductOutput, error) {
	output, err := s.repo.List(filters)
	if err != nil {
		return []dto.ProductOutput{}, err
	}

	products := make([]dto.ProductOutput, len(output))

	for i, p := range output {
		modifiersGroup := make([]dto.ModifiersGroupOutput, len(output[i].ModifiersGroups))

		for k, m := range output[i].ModifiersGroups {
			options := make([]*dto.OptionsOutput, len(m.Options))

			for l, op := range m.Options {
				options[l] = &dto.OptionsOutput{
					ID:    op.ID,
					Name:  op.Name,
					Price: op.Price,
				}
			}

			modifiersGroup[k] = dto.ModifiersGroupOutput{
				ID:            m.ID,
				Name:          m.Name,
				Type:          m.Type,
				MinSelections: m.MinSelections,
				MaxSelections: m.MaxSelections,
				Options:       options,
			}
		}

		categoryIDs := make([]uuid.UUID, len(p.Categories))
		for k, c := range p.Categories {
			categoryIDs[k] = c.ID
		}

		products[i] = dto.ProductOutput{
			Base: dto.Base{
				ID:        p.ID,
				CreatedAt: p.CreatedAt,
				UpdatedAt: p.UpdatedAt,
			},

			Name:        p.Name,
			Description: p.Description,
			Price:       p.Price,
			CategoryIDs: categoryIDs,

			Modifiers: modifiersGroup,
		}

	}
	return products, nil
}
