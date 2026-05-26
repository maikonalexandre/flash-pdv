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
	List(filters model.OrderFilters) ([]dto.OrderOutput, error)
	AddProduct(id uuid.UUID, input []*dto.OrderProductInput) error
}

type orderService struct {
	repo repository.OrderRepository
}

func NewOrderService(repo repository.OrderRepository) OrderService {
	return &orderService{repo: repo}
}

func (s *orderService) Create(operatorId uuid.UUID, input dto.CreateOrderInput) error {
	order := &model.Order{
		Type:     input.Type,
		Priority: input.Priority,

		ClientCPF:   input.ClientCPF,
		ClientName:  input.ClientName,
		ClientPhone: input.ClientPhone,

		OperatorID: &operatorId,

		Discount:   input.Discount,
		ServiceTax: input.ServiceTax,
	}

	if input.Type == "MESA" {
		order.TableNumber = input.TableNumber
	}

	if input.Type == "COMANDA" {
		order.CommandNumber = input.CommandNumber
	}

	if input.Type == "DELIVERY" {
		order.DeliveryAddressStreet = input.DeliveryAddressStreet
		order.DeliveryAddressNumber = input.DeliveryAddressNumber
		order.DeliveryAddressDistrict = input.DeliveryAddressDistrict
		order.DeliveryAddressCity = input.DeliveryAddressCity
		order.DeliveryAddressState = input.DeliveryAddressState
		order.DeliveryAddressPostalCode = input.DeliveryAddressPostalCode
		order.DeliveryAddressReference = input.DeliveryAddressReference

		order.DeliveryTax = input.DeliveryTax
	}

	subtotal := calcOrderSubtotal(input.Products)
	orderItems := getOrderItems(input.Products, order.ID)

	order.Items = orderItems

	order.Subtotal = subtotal
	order.TotalPrice = subtotal - order.Discount + order.DeliveryTax + order.ServiceTax

	return s.repo.Create(order)
}

func calcOrderSubtotal(products []*dto.OrderProductInput) uint {
	var subtotal uint = 0

	for _, p := range products {
		var modifiersTotalValue uint = 0

		for _, op := range p.Options {
			modifiersTotalValue += op.Price
		}

		subtotal += (modifiersTotalValue * p.Amount) + (p.Price * p.Amount)
	}

	return subtotal
}

func getOrderItems(products []*dto.OrderProductInput, orderId uuid.UUID) []model.OrderItem {
	var orderItems = make([]model.OrderItem, len(products))

	for i, p := range products {
		orderItems[i] = model.OrderItem{
			OrderID:     &orderId,
			Name:        p.Name,
			ProductID:   p.ID,
			Amount:      p.Amount,
			UnitPrice:   p.Price,
			TotalPrice:  p.Amount * p.Price,
			Notes:       p.Notes,
			Description: p.Description,
		}

		options := getOrderItemsOptions(p.Options, orderItems[i].ID)
		orderItems[i].Options = options
	}

	return orderItems
}

func getOrderItemsOptions(modifierOptions []*dto.OrderModifiersOptions, orderItemID uuid.UUID) []model.OrderItemOption {
	options := []model.OrderItemOption{}

	for _, op := range modifierOptions {
		options = append(options, model.OrderItemOption{
			OptionID:    op.ID,
			Name:        op.Name,
			Price:       op.Price,
			OrderItemID: orderItemID,
		})
	}

	return options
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
		items := make([]dto.OrderItemOutput, len(o.Items))

		for j, item := range o.Items {
			options := make([]dto.OrderItemOptionOutput, len(item.Options))

			for k, option := range item.Options {
				options[k] = dto.OrderItemOptionOutput{
					ID:    option.ID,
					Name:  option.Name,
					Price: option.Price,
				}
			}

			items[j] = dto.OrderItemOutput{
				ID:         item.ID,
				Name:       item.Name,
				Amount:     item.Amount,
				UnitPrice:  item.UnitPrice,
				TotalPrice: item.TotalPrice,
				Notes:      item.Notes,
				Options:    options,
			}
		}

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

			Items:       items,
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

		if o.CommandNumber != nil {
			output[i].CommandNumber = *o.CommandNumber
		}
	}

	return output, nil
}

func (s *orderService) AddProduct(id uuid.UUID, input []*dto.OrderProductInput) error {
	order, err := s.repo.GetOrderById(id)

	if err != nil {
		return err
	}

	newProductsSubtotal := calcOrderSubtotal(input)
	items := getOrderItems(input, order.ID)

	subtotal := order.Subtotal + newProductsSubtotal
	total := subtotal - order.Discount + order.DeliveryTax + order.ServiceTax

	return s.repo.AddProduct(order.ID, total, subtotal, items)
}
