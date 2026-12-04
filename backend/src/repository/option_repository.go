package repository

import (
	"errors"
	"flash-pdv/src/model"
	"flash-pdv/src/utils"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type OptionRepository interface {
	Create(option *model.Option, groupIDs []uuid.UUID) error
	Update(option *model.Option) error
	Delete(id uuid.UUID) error
	List(filters model.OptionFilters) ([]model.Option, error)
	FindManyByIds(ids []uuid.UUID) ([]model.Option, error)
	FindUsage(ids []uuid.UUID) ([]model.OptionUsage, error)
}

type optionRepository struct {
	db *gorm.DB
}

func NewOptionRepository(db *gorm.DB) OptionRepository {
	return &optionRepository{db: db}
}

// Create grava a opção e, na mesma transação, a coloca no fim de cada grupo informado.
func (r *optionRepository) Create(option *model.Option, groupIDs []uuid.UUID) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Omit("OptionCategory").Create(option).Error; err != nil {
			if errors.Is(err, gorm.ErrDuplicatedKey) {
				return model.ErrOptionAlreadyExists
			}
			return err
		}

		for _, groupID := range groupIDs {
			var group model.ModifiersGroup
			if err := tx.First(&group, "id = ?", groupID).Error; err != nil {
				if errors.Is(err, gorm.ErrRecordNotFound) {
					return model.ErrModifiersGroupNotFound
				}
				return err
			}

			var next uint
			if err := tx.Model(&model.ModifiersGroupOption{}).
				Where("modifiers_group_id = ?", groupID).
				Select("COALESCE(MAX(position) + 1, 0)").
				Scan(&next).Error; err != nil {
				return err
			}

			link := model.ModifiersGroupOption{
				ModifiersGroupID: groupID,
				OptionID:         option.ID,
				Position:         next,
			}
			if err := tx.Omit("Option").Create(&link).Error; err != nil {
				return err
			}
		}

		return nil
	})
}

func (r *optionRepository) Update(option *model.Option) error {
	result := r.db.Model(&model.Option{}).
		Where("id = ?", option.ID).
		Select("Name", "Price", "OptionCategoryID").
		Updates(option)

	if result.Error != nil {
		if errors.Is(result.Error, gorm.ErrDuplicatedKey) {
			return model.ErrOptionAlreadyExists
		}
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrOptionNotFound
	}

	return nil
}

// Delete recusa opções que ainda estão em algum grupo. Pedidos antigos guardam
// nome e preço da opção, então não dependem dela.
func (r *optionRepository) Delete(id uuid.UUID) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		var links int64
		if err := tx.Model(&model.ModifiersGroupOption{}).Where("option_id = ?", id).Count(&links).Error; err != nil {
			return err
		}

		if links > 0 {
			return model.ErrOptionInUse
		}

		result := tx.Delete(&model.Option{}, "id = ?", id)
		if result.Error != nil {
			return result.Error
		}

		if result.RowsAffected == 0 {
			return model.ErrOptionNotFound
		}

		return nil
	})
}

func (r *optionRepository) List(filters model.OptionFilters) ([]model.Option, error) {
	var options []model.Option

	query := r.db.Model(&model.Option{}).Preload("OptionCategory").Order("name")

	// Ignora acentos, maiúsculas e pontuação: "xbacon" encontra "X-Bacon".
	if term := utils.NormalizeSearch(filters.Name); term != "" {
		query = query.Where(utils.SearchableColumn("name")+" LIKE ?", "%"+term+"%")
	}

	if filters.OptionCategoryID != "" {
		query = query.Where("option_category_id = ?", filters.OptionCategoryID)
	}

	err := query.Find(&options).Error
	return options, err
}

func (r *optionRepository) FindManyByIds(ids []uuid.UUID) ([]model.Option, error) {
	var options []model.Option
	if err := r.db.Where("id IN ?", ids).Find(&options).Error; err != nil {
		return nil, err
	}

	return options, nil
}

// FindUsage lista os grupos (e seus produtos) em que cada opção aparece.
func (r *optionRepository) FindUsage(ids []uuid.UUID) ([]model.OptionUsage, error) {
	var usage []model.OptionUsage
	if len(ids) == 0 {
		return usage, nil
	}

	err := r.db.Table("modifiers_group_options AS mgo").
		Select(`mgo.option_id AS option_id,
			mg.id AS group_id,
			mg.name AS group_name,
			p.id AS product_id,
			p.name AS product_name`).
		Joins("JOIN modifiers_groups mg ON mg.id = mgo.modifiers_group_id").
		Joins("JOIN products p ON p.id = mg.product_id").
		Where("mgo.option_id IN ?", ids).
		Order("p.name, mg.position").
		Scan(&usage).Error

	return usage, err
}
