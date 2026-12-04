package repository

import (
	"errors"
	"flash-pdv/src/model"
	"flash-pdv/src/utils"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type ProductRepository interface {
	Create(product *model.Product) error
	Delete(id string) error
	Update(product *model.Product) error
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

// Update replaces the product's fields, categories and modifiers groups.
// Groups and options are recreated: order items keep their own copy of names
// and prices, and their option reference is set to NULL by the FK.
func (r *productRepository) Update(product *model.Product) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		var current model.Product
		if err := tx.First(&current, "id = ?", product.ID).Error; err != nil {
			if errors.Is(err, gorm.ErrRecordNotFound) {
				return model.ErrProductNotFound
			}
			return err
		}

		if err := tx.Model(&current).
			Select("Name", "Description", "Price").
			Updates(product).Error; err != nil {
			return err
		}

		categories := tx.Model(&current).Omit("Categories.*").Association("Categories")
		if len(product.Categories) == 0 {
			if err := categories.Clear(); err != nil {
				return err
			}
		} else if err := categories.Replace(product.Categories); err != nil {
			return err
		}

		if err := tx.Where("product_id = ?", current.ID).
			Delete(&model.ModifiersGroup{}).Error; err != nil {
			return err
		}

		if len(product.ModifiersGroups) == 0 {
			return nil
		}

		for i := range product.ModifiersGroups {
			product.ModifiersGroups[i].ProductID = &current.ID
		}

		return tx.Create(&product.ModifiersGroups).Error
	})
}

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
		Scopes(preloadModifiers)

	// Ignora acentos, maiúsculas e pontuação: "xbacon" encontra "X-Bacon".
	if term := utils.NormalizeSearch(filters.Name); term != "" {
		query = query.Where(utils.SearchableColumn("name")+" LIKE ?", "%"+term+"%")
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

	err := r.db.Scopes(preloadModifiers).
		Where("id IN ?", ids).
		Find(&products).Error

	if err != nil {
		return nil, err
	}

	return products, nil
}

// preloadModifiers carrega os grupos e as opções do cadastro, cada um na sua ordem.
func preloadModifiers(db *gorm.DB) *gorm.DB {
	return db.
		Preload("ModifiersGroups", func(db *gorm.DB) *gorm.DB {
			return db.Order("position")
		}).
		Preload("ModifiersGroups.Options", func(db *gorm.DB) *gorm.DB {
			return db.Order("position")
		}).
		Preload("ModifiersGroups.Options.Option")
}
