package service

import (
	"encoding/json"
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"
	"fmt"

	"github.com/google/uuid"
)

type OrderService interface {
	Create(operatorId uuid.UUID, input dto.CreateOrderInput) error
	Approve(id uuid.UUID) error
	Working(id uuid.UUID) error
	Ready(id uuid.UUID) error
	OutForDelivery(id uuid.UUID) error
	Completed(id uuid.UUID) error
	Canceled(id uuid.UUID) error
	List(filters model.OrderFilters) ([]dto.OrderOutput, error)
}

type orderService struct {
	repo repository.OrderRepository
}

func NewOrderService(repo repository.OrderRepository) OrderService {
	return &orderService{repo: repo}
}

func (s *orderService) Create(operatorId uuid.UUID, input dto.CreateOrderInput) error {
	// if input.Type == "DELIVERY" {
	// 	if input.DeliveryAddressStreet == "" {
	// 	}
	// 	if input.DeliveryAddressNumber == "" {
	// 	}
	// 	if input.DeliveryAddressDistrict == "" {
	// 	}
	// 	if input.DeliveryAddressCity == "" {
	// 	}
	// 	if input.DeliveryAddressState == "" {
	// 	}
	// 	if input.DeliveryAddressPostalCode == "" {
	// 	}
	// 	if input.DeliveryAddressReference == "" {
	// 	}
	// }

	// if input.Type == "MESA" {
	// 	if input.TableNumber == nil {
	// 	}
	// }

	var subtotal uint = 0

	for _, p := range input.Products {
		var modifiersTotalPrice uint

		for _, m := range p.Modifiers {
			for _, op := range m.Options {
				modifiersTotalPrice += op.Price
			}
		}

		subtotal += modifiersTotalPrice + p.Price
	}

	products, err := json.Marshal(input.Products)
	if err != nil {
		return fmt.Errorf("error while marshaling products: %w", err)
	}

	order := &model.Order{
		Type:     input.Type,
		Priority: input.Priority,

		ClientCPF:   input.ClientCPF,
		ClientName:  input.ClientName,
		ClientPhone: input.ClientPhone,

		TableNumber: input.TableNumber,
		OperatorID:  &operatorId,

		DeliveryAddressStreet:     input.DeliveryAddressStreet,
		DeliveryAddressNumber:     input.DeliveryAddressNumber,
		DeliveryAddressDistrict:   input.DeliveryAddressDistrict,
		DeliveryAddressCity:       input.DeliveryAddressCity,
		DeliveryAddressState:      input.DeliveryAddressState,
		DeliveryAddressPostalCode: input.DeliveryAddressPostalCode,
		DeliveryAddressReference:  input.DeliveryAddressReference,

		Products: json.RawMessage(products),

		DeliveryTax: input.DeliveryTax,
		Discount:    input.Discount,
		ServiceTax:  input.ServiceTax,

		Subtotal:   subtotal,
		TotalPrice: subtotal - input.Discount + input.DeliveryTax + input.ServiceTax,
	}

	return s.repo.Create(order)
}

func (s *orderService) Approve(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "CONFIRMADO",
	}

	return s.repo.Update(order)
}

func (s *orderService) Working(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "EM_PREPARO",
	}

	return s.repo.Update(order)
}

func (s *orderService) Ready(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "PRONTO",
	}

	return s.repo.Update(order)
}

func (s *orderService) OutForDelivery(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "SAIU_ENTREGA",
	}

	return s.repo.Update(order)
}

func (s *orderService) Completed(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "FINALIZADO",
	}

	return s.repo.Update(order)
}

func (s *orderService) Canceled(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "CANCELADO",
	}

	return s.repo.Update(order)
}

func (s *orderService) List(filters model.OrderFilters) ([]dto.OrderOutput, error) {
	orders, err := s.repo.List(filters)
	if err != nil {
		return nil, err
	}

	output := make([]dto.OrderOutput, len(orders))

	for i, o := range orders {
		output[i] = dto.OrderOutput{
			ID:       o.ID,
			Number:   o.Number,
			Status:   o.Status,
			Type:     o.Type,
			Priority: o.Priority,

			ClientCPF:   o.ClientCPF,
			ClientName:  o.ClientName,
			ClientPhone: o.ClientPhone,

			DeliveryAddressStreet:     o.DeliveryAddressStreet,
			DeliveryAddressNumber:     o.DeliveryAddressNumber,
			DeliveryAddressDistrict:   o.DeliveryAddressDistrict,
			DeliveryAddressCity:       o.DeliveryAddressCity,
			DeliveryAddressState:      o.DeliveryAddressState,
			DeliveryAddressPostalCode: o.DeliveryAddressPostalCode,
			DeliveryAddressReference:  o.DeliveryAddressReference,

			Products:    o.Products,
			Subtotal:    o.Subtotal,
			Discount:    o.Discount,
			DeliveryTax: o.DeliveryTax,
			ServiceTax:  o.ServiceTax,
			TotalPrice:  o.TotalPrice,

			CreatedAt: o.CreatedAt,
			UpdatedAt: o.UpdatedAt,

			Origin: o.Origin,
		}

		if o.TableNumber != nil {
			output[i].TableNumber = *o.TableNumber
		}
	}

	return output, nil
}
