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
	repo               repository.ProductRepository
	modifiersGroupRepo repository.ModifiersGroupRepository
	optionRepo         repository.OptionRepository
	categoryRepo       repository.CategoryRepository
}

func NewProductService(repo repository.ProductRepository, modifiersGroupRepo repository.ModifiersGroupRepository, optionRepo repository.OptionRepository, categoryRepo repository.CategoryRepository) ProductService {
	return &productService{repo: repo, modifiersGroupRepo: modifiersGroupRepo, optionRepo: optionRepo, categoryRepo: categoryRepo}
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
		Name:        input.Name,
		Description: input.Description,
		Price:       input.Price,
		Categories:  categories,
	}

	err := s.repo.Create(product)
	if err != nil {
		return err
	}

	if input.Modifiers != nil {
		for _, m := range input.Modifiers {
			modifierGroup := &model.ModifiersGroup{
				Name:          m.Name,
				Type:          m.Type,
				MinSelections: m.MinSelections,
				MaxSelections: m.MaxSelections,
				ProductID:     &product.ID,
			}

			err := s.modifiersGroupRepo.Create(modifierGroup)
			if err != nil {
				return err
			}

			for _, op := range m.Options {
				option := &model.Option{
					Name:             op.Name,
					Price:            op.Price,
					ModifiersGroupID: &modifierGroup.ID,
				}

				err := s.optionRepo.Create(option)
				if err != nil {
					return err
				}
			}

		}
	}

	return nil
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
		categories := make([]string, len(p.Categories))

		for j, c := range p.Categories {
			categories[j] = c.Name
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
			Categories:  categories,

			Modifiers: p.ModifiersGroups,
		}

	}
	return products, nil
}
