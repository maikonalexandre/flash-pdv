package repository

import (
	"errors"
	"flash-pdv/src/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type OptionCategoryRepository interface {
	Create(category *model.OptionCategory) error
	Delete(id string) error
	FindAll() ([]*model.OptionCategory, error)
	FindById(id uuid.UUID) (*model.OptionCategory, error)
}

type optionCategoryRepository struct {
	db *gorm.DB
}

func NewOptionCategoryRepository(db *gorm.DB) OptionCategoryRepository {
	return &optionCategoryRepository{db: db}
}

func (r *optionCategoryRepository) Create(category *model.OptionCategory) error {
	err := r.db.Create(category).Error
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return model.ErrOptionCategoryAlreadyExists
		}

		return err
	}
	return nil
}

// Delete recusa categorias que ainda têm opções: toda opção precisa de uma categoria.
func (r *optionCategoryRepository) Delete(id string) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		var options int64
		if err := tx.Model(&model.Option{}).Where("option_category_id = ?", id).Count(&options).Error; err != nil {
			return err
		}

		if options > 0 {
			return model.ErrOptionCategoryInUse
		}

		result := tx.Delete(&model.OptionCategory{}, "id = ?", id)
		if result.Error != nil {
			return result.Error
		}

		if result.RowsAffected == 0 {
			return model.ErrOptionCategoryNotFound
		}

		return nil
	})
}

func (r *optionCategoryRepository) FindAll() ([]*model.OptionCategory, error) {
	var categories []*model.OptionCategory
	if err := r.db.Order("name").Find(&categories).Error; err != nil {
		return nil, err
	}

	return categories, nil
}

func (r *optionCategoryRepository) FindById(id uuid.UUID) (*model.OptionCategory, error) {
	var category model.OptionCategory
	if err := r.db.First(&category, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, model.ErrOptionCategoryNotFound
		}
		return nil, err
	}

	return &category, nil
}
