package repository

import (
	"flash-pdv/src/model"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ProductRepository interface {
	Create(product *model.Product) error
	Delete(id string) error
	// Update(product *model.Product) error
	// FindAll() ([]*model.Product, error)
	List(filters model.ProductFilters) ([]model.Product, error)
	FindManyByIds(ids []uuid.UUID) ([]model.Product, error)
}

type productRepository struct {
	db *gorm.DB
}

func NewProductRepository(db *gorm.DB) ProductRepository {
	return &productRepository{db: db}
}

func (r *productRepository) Create(product *model.Product) error {
	return r.db.Omit("Categories.*").Create(product).Error
}

// func (r *productRepository) Update(product *model.Product) error {
// 	return r.db.Save(product).Error
// }

func (r *productRepository) Delete(id string) error {
	result := r.db.Delete(&model.Product{}, "id = ?", id)

	if result.Error != nil {
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrProductNotFound
	}

	return nil
}

// func (r *productRepository) FindAll() ([]*model.Product, error) {
// 	var products []*model.Product
// 	if err := r.db.Find(&products).Error; err != nil {
// 		return nil, err
// 	}

// 	return products, nil
// }

func (r *productRepository) List(filters model.ProductFilters) ([]model.Product, error) {
	var products []model.Product

	query := r.db.Model(&model.Product{}).
		Preload("Categories").
		Preload("ModifiersGroups").
		Preload("ModifiersGroups.Options")

	if filters.Name != "" {
		query = query.Where("name ILIKE ?", "%"+filters.Name+"%")
	}

	if filters.CategoryID != "" {
		query = query.Where(`
		id IN (
			SELECT product_id
			FROM product_categories
			WHERE category_id = ?
		)
	`, filters.CategoryID)
	}

	err := query.Find(&products).Error
	return products, err
}

func (r *productRepository) FindManyByIds(ids []uuid.UUID) ([]model.Product, error) {
	var products []model.Product

	err := r.db.Preload("ModifiersGroups.Options").
		Where("id IN ?", ids).
		Find(&products).Error

	if err != nil {
		return nil, err
	}

	return products, nil
}
