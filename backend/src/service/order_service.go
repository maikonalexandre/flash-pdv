package service

import (
	"flash-pdv/src/dto"
	"flash-pdv/src/model"
	"flash-pdv/src/repository"

	"github.com/google/uuid"
)

type OrderService interface {
	Create(operatorId uuid.UUID, input dto.CreateOrderInput) (dto.OrderOutput, error)
	Approve(id uuid.UUID) error
	Working(id uuid.UUID) error
	Ready(id uuid.UUID) error
	OutForDelivery(id uuid.UUID) error
	Completed(id uuid.UUID) error
	Canceled(id uuid.UUID) error
	List(filters model.OrderFilters) ([]dto.OrderOutput, error)
	GetById(id uuid.UUID) (dto.OrderOutput, error)
	AddProduct(id uuid.UUID, input []*dto.OrderProductInput) error
	RemoveProduct(orderId uuid.UUID, itemId uuid.UUID) error
	UpdateDeliveryInfo(orderId uuid.UUID, input dto.UpdateOrderDeliveryInfoInput) error
	Close(orderId uuid.UUID, input dto.CloseOrderInput) error
}

type orderService struct {
	repo repository.OrderRepository
}

func NewOrderService(repo repository.OrderRepository) OrderService {
	return &orderService{repo: repo}
}

func (s *orderService) Create(operatorId uuid.UUID, input dto.CreateOrderInput) (dto.OrderOutput, error) {
	order := &model.Order{
		Type:     input.Type,
		Priority: input.Priority,
		Status:   "CONFIRMADO",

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

	if err := s.repo.Create(order); err != nil {
		return dto.OrderOutput{}, err
	}

	return toOrderOutput(*order), nil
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

func isOrderClosed(status string) bool {
	return status == "FINALIZADO" || status == "CANCELADO"
}

func (s *orderService) Close(orderId uuid.UUID, input dto.CloseOrderInput) error {
	order, err := s.repo.GetOrderById(orderId)
	if err != nil {
		return err
	}

	if isOrderClosed(order.Status) {
		return model.ErrOrderAlreadyClosed
	}

	var total uint
	payments := make([]model.Payment, len(input.Payments))

	for i, p := range input.Payments {
		total += p.Amount

		payment := model.Payment{
			OrderID: &orderId,
			Method:  p.Method,
			Amount:  p.Amount,
		}

		if p.Method == "DINHEIRO" {
			if p.AmountReceived == nil || *p.AmountReceived < p.Amount {
				return model.ErrInsufficientAmountReceived
			}

			change := *p.AmountReceived - p.Amount
			payment.AmountReceived = p.AmountReceived
			payment.ChangeAmount = &change
		}

		payments[i] = payment
	}

	if total != order.TotalPrice {
		return model.ErrPaymentAmountMismatch
	}

	return s.repo.Close(orderId, payments)
}

func (s *orderService) Canceled(id uuid.UUID) error {
	order := &model.Order{
		Base:   model.Base{ID: id},
		Status: "CANCELADO",
	}

	return s.repo.Update(order)
}

func toOrderOutput(o model.Order) dto.OrderOutput {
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

	payments := make([]dto.PaymentOutput, len(o.Payments))
	for j, payment := range o.Payments {
		payments[j] = dto.PaymentOutput{
			ID:             payment.ID,
			Method:         payment.Method,
			Amount:         payment.Amount,
			AmountReceived: payment.AmountReceived,
			ChangeAmount:   payment.ChangeAmount,
		}
	}

	output := dto.OrderOutput{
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
		Payments:    payments,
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
		output.TableNumber = *o.TableNumber
	}

	if o.CommandNumber != nil {
		output.CommandNumber = *o.CommandNumber
	}

	return output
}

func (s *orderService) List(filters model.OrderFilters) ([]dto.OrderOutput, error) {
	orders, err := s.repo.List(filters)
	if err != nil {
		return nil, err
	}

	output := make([]dto.OrderOutput, len(orders))

	for i, o := range orders {
		output[i] = toOrderOutput(o)
	}

	return output, nil
}

func (s *orderService) GetById(id uuid.UUID) (dto.OrderOutput, error) {
	order, err := s.repo.GetOrderById(id)
	if err != nil {
		return dto.OrderOutput{}, err
	}

	return toOrderOutput(order), nil
}

func (s *orderService) AddProduct(id uuid.UUID, input []*dto.OrderProductInput) error {
	order, err := s.repo.GetOrderById(id)

	if err != nil {
		return err
	}

	if isOrderClosed(order.Status) {
		return model.ErrOrderClosed
	}

	newProductsSubtotal := calcOrderSubtotal(input)
	items := getOrderItems(input, order.ID)

	subtotal := order.Subtotal + newProductsSubtotal
	total := subtotal - order.Discount + order.DeliveryTax + order.ServiceTax

	return s.repo.AddProduct(order.ID, total, subtotal, items)
}

func itemContribution(item model.OrderItem) uint {
	var optionsTotal uint = 0

	for _, op := range item.Options {
		optionsTotal += op.Price
	}

	return item.Amount * (item.UnitPrice + optionsTotal)
}

func (s *orderService) UpdateDeliveryInfo(orderId uuid.UUID, input dto.UpdateOrderDeliveryInfoInput) error {
	existing, err := s.repo.GetOrderById(orderId)
	if err != nil {
		return err
	}

	if existing.Type != "DELIVERY" {
		return model.ErrOrderWrongType
	}

	if isOrderClosed(existing.Status) {
		return model.ErrOrderClosed
	}

	order := &model.Order{
		Base: model.Base{ID: orderId},

		ClientName:  input.ClientName,
		ClientPhone: input.ClientPhone,
		ClientCPF:   input.ClientCPF,

		DeliveryAddressStreet:     input.DeliveryAddressStreet,
		DeliveryAddressNumber:     input.DeliveryAddressNumber,
		DeliveryAddressDistrict:   input.DeliveryAddressDistrict,
		DeliveryAddressCity:       input.DeliveryAddressCity,
		DeliveryAddressState:      input.DeliveryAddressState,
		DeliveryAddressPostalCode: input.DeliveryAddressPostalCode,
		DeliveryAddressReference:  input.DeliveryAddressReference,
	}

	return s.repo.Update(order)
}

func (s *orderService) RemoveProduct(orderId uuid.UUID, itemId uuid.UUID) error {
	order, err := s.repo.GetOrderById(orderId)
	if err != nil {
		return err
	}

	if isOrderClosed(order.Status) {
		return model.ErrOrderClosed
	}

	item, err := s.repo.GetOrderItemById(orderId, itemId)
	if err != nil {
		return err
	}

	subtotal := order.Subtotal - itemContribution(item)
	total := subtotal - order.Discount + order.DeliveryTax + order.ServiceTax

	return s.repo.RemoveItem(orderId, itemId, subtotal, total)
}
