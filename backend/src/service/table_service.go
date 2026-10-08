package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
)

type TableService interface {
	Create(input dto.CreateTableInput) error
	CreateBatch(input dto.CreateTablesBatchInput) error
	Delete(id string) error
	FindAll() ([]dto.TableOutput, error)
	GetTableById(id string) (dto.TableOutput, error)
	GetTableByNumber(number uint) (dto.TableOutput, error)
}

type tableService struct {
	repo      repository.TableRepository
	orderRepo repository.OrderRepository
}

func NewTableService(repo repository.TableRepository, orderRepo repository.OrderRepository) TableService {
	return &tableService{repo: repo, orderRepo: orderRepo}
}

func (s *tableService) Create(input dto.CreateTableInput) error {
	table := &model.Table{
		Number: input.Number,
	}

	return s.repo.Create(table)
}

func (s *tableService) CreateBatch(input dto.CreateTablesBatchInput) error {
	tables := make([]*model.Table, len(input.Numbers))
	for i, number := range input.Numbers {
		tables[i] = &model.Table{Number: number}
	}

	return s.repo.CreateBatch(tables)
}

func (s *tableService) FindAll() ([]dto.TableOutput, error) {
	tables, err := s.repo.FindAll()

	if err != nil {
		return nil, err
	}

	output := make([]dto.TableOutput, len(tables))
	for i, t := range tables {
		output[i] = dto.TableOutput{
			Base: dto.Base{
				ID:        t.ID,
				CreatedAt: t.CreatedAt,
				UpdatedAt: t.UpdatedAt,
			},

			Number: t.Number,
		}
	}

	return output, nil
}

func (s *tableService) Delete(id string) error {
	table, err := s.repo.GetTableById(id)
	if err != nil {
		return err
	}

	hasActiveOrder, err := s.orderRepo.HasActiveOrder(model.OrderFilters{TableNumber: table.Number})
	if err != nil {
		return err
	}

	if hasActiveOrder {
		return model.ErrTableHasActiveOrder
	}

	return s.repo.Delete(id)
}

func (s *tableService) GetTableById(id string) (dto.TableOutput, error) {
	table, err := s.repo.GetTableById(id)

	output := dto.TableOutput{
		Base: dto.Base{
			ID:        table.ID,
			CreatedAt: table.CreatedAt,
			UpdatedAt: table.UpdatedAt,
		},
		Number: table.Number,
	}

	if err != nil {
		return dto.TableOutput{}, err
	}

	return output, nil
}

func (s *tableService) GetTableByNumber(number uint) (dto.TableOutput, error) {
	table, err := s.repo.GetTableByNumber(number)

	output := dto.TableOutput{
		Base: dto.Base{
			ID:        table.ID,
			CreatedAt: table.CreatedAt,
			UpdatedAt: table.UpdatedAt,
		},
		Number: table.Number,
	}

	if err != nil {
		return dto.TableOutput{}, err
	}

	return output, nil
}
