package repository

import (
	"errors"
	"flash-pdv/src/model"
	"fmt"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type OrderRepository interface {
	Create(order *model.Order) error
	Update(order *model.Order) error
	GetOrderById(id uuid.UUID) (model.Order, error)
	List(filters model.OrderFilters) ([]model.Order, error)
	HasActiveOrder(filters model.OrderFilters) (bool, error)
	AddProduct(id uuid.UUID, total uint, subtotal uint, items []model.OrderItem) error
	GetOrderItemById(orderId uuid.UUID, itemId uuid.UUID) (model.OrderItem, error)
	RemoveItem(orderId uuid.UUID, itemId uuid.UUID, orderSubtotal uint, orderTotal uint) error
	Close(orderId uuid.UUID, payments []model.Payment) error
}

type orderRepository struct {
	db *gorm.DB
}

func NewOrderRepository(db *gorm.DB) OrderRepository {
	return &orderRepository{db: db}
}

func (r *orderRepository) Create(order *model.Order) error {
	return r.db.Create(order).Error
}

func (r *orderRepository) Update(order *model.Order) error {
	result := r.db.Model(&model.Order{}).Where("id = ?", order.ID).Updates(order)

	if result.Error != nil {
		fmt.Printf("error %s", result.Error)
		return result.Error
	}

	if result.RowsAffected == 0 {
		return model.ErrOrderNotFound
	}

	return nil
}

func (r *orderRepository) List(filters model.OrderFilters) ([]model.Order, error) {
	var orders []model.Order
	query := r.db.Model(&model.Order{}).Preload("Items").Preload("Items.Options").Preload("Payments")

	if filters.TableNumber != 0 {
		query = query.Where("table_number = ?", filters.TableNumber)
	}

	if filters.CommandNumber != 0 {
		query = query.Where("command_number = ?", filters.CommandNumber)
	}

	if len(filters.Statuses) > 0 {
		query = query.Where("status IN ?", filters.Statuses)
	}

	if filters.Type != "" {
		query = query.Where("type = ?", filters.Type)
	}

	if err := query.Order("created_at ASC").Debug().Find(&orders).Error; err != nil {
		return nil, err
	}

	return orders, nil
}

func (r *orderRepository) HasActiveOrder(filters model.OrderFilters) (bool, error) {
	var count int64
	query := r.db.Model(&model.Order{}).Where("status NOT IN ?", []string{"FINALIZADO", "CANCELADO"})

	if filters.TableNumber != 0 {
		query = query.Where("table_number = ?", filters.TableNumber)
	}

	if filters.CommandNumber != 0 {
		query = query.Where("command_number = ?", filters.CommandNumber)
	}

	if err := query.Count(&count).Error; err != nil {
		return false, err
	}

	return count > 0, nil
}

func (r *orderRepository) GetOrderById(id uuid.UUID) (model.Order, error) {
	var order model.Order
	if err := r.db.Preload("Items").Preload("Items.Options").Preload("Payments").
		First(&order, "id = ?", id).Error; err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.Order{}, model.ErrOrderNotFound
		}
		return model.Order{}, err
	}

	return order, nil
}

func (r *orderRepository) AddProduct(id uuid.UUID, total uint, subtotal uint, items []model.OrderItem) error {
	return r.db.Transaction(func(tx *gorm.DB) error {

		if err := tx.Create(&items).Error; err != nil {
			return err
		}

		result := tx.Model(&model.Order{}).
			Where("id = ?", id).
			Updates(map[string]any{
				"total_price": total,
				"subtotal":    subtotal,
			})

		if result.Error != nil {
			return result.Error
		}

		if result.RowsAffected == 0 {
			return model.ErrOrderNotFound
		}

		return nil
	})
}

func (r *orderRepository) Close(orderId uuid.UUID, payments []model.Payment) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		// pedido com total zero fecha sem pagamentos, e o GORM recusa Create de slice vazio
		if len(payments) > 0 {
			if err := tx.Create(&payments).Error; err != nil {
				return err
			}
		}

		result := tx.Model(&model.Order{}).
			Where("id = ?", orderId).
			Update("status", "FINALIZADO")

		if result.Error != nil {
			return result.Error
		}

		if result.RowsAffected == 0 {
			return model.ErrOrderNotFound
		}

		return nil
	})
}

func (r *orderRepository) GetOrderItemById(orderId uuid.UUID, itemId uuid.UUID) (model.OrderItem, error) {
	var item model.OrderItem

	err := r.db.Preload("Options").
		First(&item, "id = ? AND order_id = ?", itemId, orderId).Error

	if err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.OrderItem{}, model.ErrOrderItemNotFound
		}
		return model.OrderItem{}, err
	}

	return item, nil
}

func (r *orderRepository) RemoveItem(orderId uuid.UUID, itemId uuid.UUID, orderSubtotal uint, orderTotal uint) error {
	return r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Where("order_item_id = ?", itemId).Delete(&model.OrderItemOption{}).Error; err != nil {
			return err
		}

		result := tx.Where("id = ? AND order_id = ?", itemId, orderId).Delete(&model.OrderItem{})

		if result.Error != nil {
			return result.Error
		}

		if result.RowsAffected == 0 {
			return model.ErrOrderItemNotFound
		}

		result = tx.Model(&model.Order{}).
			Where("id = ?", orderId).
			Updates(map[string]any{
				"subtotal":    orderSubtotal,
				"total_price": orderTotal,
			})

		if result.Error != nil {
			return result.Error
		}

		if result.RowsAffected == 0 {
			return model.ErrOrderNotFound
		}

		return nil
	})
}
