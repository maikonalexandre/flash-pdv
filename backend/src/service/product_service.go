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
	optionRepo   repository.OptionRepository
}

func NewProductService(repo repository.ProductRepository, categoryRepo repository.CategoryRepository, optionRepo repository.OptionRepository) ProductService {
	return &productService{repo: repo, categoryRepo: categoryRepo, optionRepo: optionRepo}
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

	modifiersGroups, err := s.buildModifiersGroups(input.Modifiers)
	if err != nil {
		return err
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

func (s *productService) Update(id uuid.UUID, input dto.UpdateProductInput) error {
	categories := []model.Category{}

	if len(input.CategoryIDs) > 0 {
		response, err := s.categoryRepo.FindManyByIds(input.CategoryIDs)
		if err != nil {
			return err
		}

		categories = response
	}

	modifiersGroups, err := s.buildModifiersGroups(input.Modifiers)
	if err != nil {
		return err
	}

	product := &model.Product{
		Base:            model.Base{ID: id},
		Name:            input.Name,
		Description:     input.Description,
		Price:           input.Price,
		Categories:      categories,
		ModifiersGroups: modifiersGroups,
	}

	// O repositório substitui campos, categorias e grupos em uma única transação
	return s.repo.Update(product)
}

// buildModifiersGroups liga os grupos às opções do cadastro. Uma opção só pode
// aparecer uma vez por produto: é assim que o pedido sabe em qual grupo contá-la.
func (s *productService) buildModifiersGroups(input []*dto.CreateModifiersGroupInput) ([]model.ModifiersGroup, error) {
	ids := []uuid.UUID{}
	seen := make(map[uuid.UUID]bool)

	for _, m := range input {
		for _, id := range m.OptionIDs {
			if seen[id] {
				return nil, model.ErrOptionRepeatedInProduct
			}
			seen[id] = true
			ids = append(ids, id)
		}
	}

	if len(ids) > 0 {
		found, err := s.optionRepo.FindManyByIds(ids)
		if err != nil {
			return nil, err
		}

		if len(found) != len(ids) {
			return nil, model.ErrOptionNotFound
		}
	}

	modifiersGroups := make([]model.ModifiersGroup, len(input))

	for i, m := range input {
		options := make([]model.ModifiersGroupOption, len(m.OptionIDs))

		for k, id := range m.OptionIDs {
			options[k] = model.ModifiersGroupOption{
				OptionID: id,
				Position: uint(k),
			}
		}

		modifiersGroups[i] = model.ModifiersGroup{
			Name:          m.Name,
			Type:          m.Type,
			MinSelections: m.MinSelections,
			MaxSelections: m.MaxSelections,
			Position:      uint(i),
			Options:       options,
		}
	}

	return modifiersGroups, nil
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

			for l, link := range m.Options {
				options[l] = &dto.OptionsOutput{
					ID:    link.OptionID,
					Name:  link.Option.Name,
					Price: link.Option.Price,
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
