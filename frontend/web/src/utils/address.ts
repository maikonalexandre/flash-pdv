import type { Order } from '@/_types/order';

export const formatDeliveryAddress = (order: Order) => {
	const streetLine =
		order.delivery_address_street && order.delivery_address_number
			? `${order.delivery_address_street}, ${order.delivery_address_number}`
			: order.delivery_address_street;

	const cityLine =
		order.delivery_address_city && order.delivery_address_state
			? `${order.delivery_address_city}/${order.delivery_address_state}`
			: order.delivery_address_city;

	return [streetLine, order.delivery_address_district, cityLine]
		.filter(Boolean)
		.join(' - ');
};
