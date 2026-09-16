import { useMutation } from '@tanstack/react-query';
import type { AddOrderProductInput } from '@/api/order-service';
import { OrderService } from '@/api/order-service';

type AddProductsVariables = {
	orderId: string;
	products: AddOrderProductInput[];
};

export const useAddProductsMutation = () => {
	return useMutation({
		mutationFn: ({ orderId, products }: AddProductsVariables) =>
			OrderService.addProducts(orderId, products),
	});
};
