package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
)

type CommandService interface {
	Create(input dto.CreateCommandInput) error
	CreateBatch(input dto.CreateCommandsBatchInput) error
	Delete(id string) error
	FindAll() ([]dto.CommandOutput, error)
	GetCommandById(id string) (dto.CommandOutput, error)
	GetCommandByNumber(number uint) (dto.CommandOutput, error)
}

type commandService struct {
	repo      repository.CommandRepository
	orderRepo repository.OrderRepository
}

func NewCommandService(repo repository.CommandRepository, orderRepo repository.OrderRepository) CommandService {
	return &commandService{repo: repo, orderRepo: orderRepo}
}

func (s *commandService) Create(input dto.CreateCommandInput) error {
	command := &model.Command{
		Number: input.Number,
	}

	return s.repo.Create(command)
}

func (s *commandService) CreateBatch(input dto.CreateCommandsBatchInput) error {
	commands := make([]*model.Command, len(input.Numbers))
	for i, number := range input.Numbers {
		commands[i] = &model.Command{Number: number}
	}

	return s.repo.CreateBatch(commands)
}

func (s *commandService) FindAll() ([]dto.CommandOutput, error) {
	commands, err := s.repo.FindAll()

	if err != nil {
		return nil, err
	}

	output := make([]dto.CommandOutput, len(commands))
	for i, t := range commands {
		output[i] = dto.CommandOutput{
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

func (s *commandService) Delete(id string) error {
	command, err := s.repo.GetCommandById(id)
	if err != nil {
		return err
	}

	hasActiveOrder, err := s.orderRepo.HasActiveOrder(model.OrderFilters{CommandNumber: command.Number})
	if err != nil {
		return err
	}

	if hasActiveOrder {
		return model.ErrCommandHasActiveOrder
	}

	return s.repo.Delete(id)
}

func (s *commandService) GetCommandById(id string) (dto.CommandOutput, error) {
	command, err := s.repo.GetCommandById(id)

	output := dto.CommandOutput{
		Base: dto.Base{
			ID:        command.ID,
			CreatedAt: command.CreatedAt,
			UpdatedAt: command.UpdatedAt,
		},
		Number: command.Number,
	}

	if err != nil {
		return dto.CommandOutput{}, err
	}

	return output, nil
}

func (s *commandService) GetCommandByNumber(number uint) (dto.CommandOutput, error) {
	command, err := s.repo.GetCommandByNumber(number)

	output := dto.CommandOutput{
		Base: dto.Base{
			ID:        command.ID,
			CreatedAt: command.CreatedAt,
			UpdatedAt: command.UpdatedAt,
		},
		Number: command.Number,
	}

	if err != nil {
		return dto.CommandOutput{}, err
	}

	return output, nil
}
