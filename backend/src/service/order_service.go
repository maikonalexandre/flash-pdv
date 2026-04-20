package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"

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

		Products: input.Products,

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
