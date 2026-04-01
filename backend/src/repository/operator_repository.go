package repository

import (
	"errors"
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type OperatorRepository interface {
	Create(operator *model.Operator) error
	FindAll() ([]*model.Operator, error)
	Delete(id string) error
	FindByLogin(login string) (*model.Operator, error)
}

type operatorRepository struct {
	db *gorm.DB
}

func NewOperatorRepository(db *gorm.DB) OperatorRepository {
	return &operatorRepository{db: db}
}

func (r *operatorRepository) Create(operator *model.Operator) error {
	err := r.db.Create(operator).Error
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return model.ErrOperatorAlreadyExists
		}

		return err
	}
	return nil
}

func (r *operatorRepository) Delete(id string) error {
	result := r.db.Delete(&model.Operator{}, "id = ?", id)

	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrOperatorNotFound
	}

	return nil
}

func (r *operatorRepository) FindAll() ([]*model.Operator, error) {
	var operators []*model.Operator
	if err := r.db.Find(&operators).Error; err != nil {
		return nil, err
	}

	return operators, nil
}

func (r *operatorRepository) FindByLogin(login string) (*model.Operator, error) {
	var operator model.Operator
	err := r.db.Where("login = ?", login).First(&operator).Error

	if err != nil {
		return nil, err
	}

	return &operator, nil
}
