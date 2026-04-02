package repository

import (
	"flash-pdv/src/model"

	"gorm.io/gorm"
)

type OptionRepository interface {
	Create(option *model.Option) error
	Delete(id string) error
	// Update(option *model.Option) error
	// FindAll() ([]*model.Option, error)
}

type optionRepository struct {
	db *gorm.DB
}

func NewOptionRepository(db *gorm.DB) OptionRepository {
	return &optionRepository{db: db}
}

func (r *optionRepository) Create(option *model.Option) error {
	return r.db.Create(option).Error
}

// func (r *optionRepository) Update(option *model.Option) error {
// 	return r.db.Save(option).Error
// }

func (r *optionRepository) Delete(id string) error {
	return r.db.Delete(&model.Option{}, "id = ?", id).Error
}

// func (r *optionRepository) FindAll() ([]*model.Option, error) {
// 	var options []*model.Option
// 	if err := r.db.Find(&options).Error; err != nil {
// 		return nil, err
// 	}

// 	return options, nil
// }
