package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"fmt"
)

type ProductService interface {
	Create(input dto.CreateProductInput) error
	Delete(id string) error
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

	modifiersGroups := make([]model.ModifiersGroup, len(input.Modifiers))

	for i, m := range input.Modifiers {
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

	product := &model.Product{
		Name:            input.Name,
		Description:     input.Description,
		Price:           input.Price,
		Categories:      categories,
		ModifiersGroups: modifiersGroups,
	}

	// GORM persiste produto, grupos de modificadores e opções em uma única transação
	return s.repo.Create(product)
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
				Name:          m.Name,
				Type:          m.Type,
				MinSelections: m.MinSelections,
				MaxSelections: m.MaxSelections,
				Options:       options,
			}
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

			Modifiers: modifiersGroup,
		}

	}
	return products, nil
}
