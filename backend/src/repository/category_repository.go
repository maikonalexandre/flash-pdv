package repository

import (
	"errors"
	"flash-pdv/src/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type CategoryRepository interface {
	Create(category *model.Category) error
	Delete(id string) error
	FindManyByIds(ids []uuid.UUID) ([]model.Category, error)
	FindAll() ([]*model.Category, error)
}

type categoryRepository struct {
	db *gorm.DB
}

func NewCategoryRepository(db *gorm.DB) CategoryRepository {
	return &categoryRepository{db: db}
}

func (r *categoryRepository) Create(category *model.Category) error {
	err := r.db.Create(category).Error
	if err != nil {
		if errors.Is(err, gorm.ErrDuplicatedKey) {
			return model.ErrCategoryAlreadyExists
		}

		return err
	}
	return nil
}

func (r *categoryRepository) Delete(id string) error {
	result := r.db.Delete(&model.Category{}, "id = ?", id)

	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrCategoryNotFound
	}

	return nil
}

func (r *categoryRepository) FindManyByIds(ids []uuid.UUID) ([]model.Category, error) {
	var categories []model.Category
	err := r.db.Where("id IN ?", ids).Find(&categories).Error
	if err != nil {
		return nil, err
	}

	return categories, nil
}

func (r *categoryRepository) FindAll() ([]*model.Category, error) {
	var categories []*model.Category
	if err := r.db.Find(&categories).Error; err != nil {
		return nil, err
	}

	return categories, nil
}
