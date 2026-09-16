package repository

import (
	"errors"
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type CommandRepository interface {
	Create(command *model.Command) error
	CreateBatch(commands []*model.Command) error
	FindAll() ([]*model.Command, error)
	Delete(id string) error
	GetCommandById(id string) (model.Command, error)
	GetCommandByNumber(number uint) (model.Command, error)
}

type commandRepository struct {
	db *gorm.DB
}

func NewCommandRepository(db *gorm.DB) CommandRepository {
	return &commandRepository{db: db}
}

func (r *commandRepository) Create(command *model.Command) error {
	err := r.db.Create(command).Error
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return model.ErrCommandAlreadyExists
		}

		return err
	}
	return nil
}

func (r *commandRepository) CreateBatch(commands []*model.Command) error {
	err := r.db.Create(&commands).Error
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return model.ErrCommandAlreadyExists
		}

		return err
	}
	return nil
}

func (r *commandRepository) Delete(id string) error {
	result := r.db.Delete(&model.Command{}, "id = ?", id)

	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrCommandNotFound
	}

	return nil
}

func (r *commandRepository) FindAll() ([]*model.Command, error) {
	var commands []*model.Command
	if err := r.db.Find(&commands).Error; err != nil {
		return nil, err
	}

	return commands, nil
}

func (r *commandRepository) GetCommandById(id string) (model.Command, error) {
	var command model.Command
	if err := r.db.First(&command, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.Command{}, model.ErrCommandNotFound
		}
		return model.Command{}, err
	}

	return command, nil
}

func (r *commandRepository) GetCommandByNumber(number uint) (model.Command, error) {
	var command model.Command
	if err := r.db.First(&command, "number = ?", number).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.Command{}, model.ErrCommandNotFound
		}
		return model.Command{}, err
	}

	return command, nil
}
