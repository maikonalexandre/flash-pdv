import { useMutation } from '@tanstack/react-query';
import { OrderService } from '@/api/order-service';

type RemoveOrderItemVariables = {
	orderId: string;
	itemId: string;
};

export const useRemoveOrderItemMutation = () => {
	return useMutation({
		mutationFn: ({ orderId, itemId }: RemoveOrderItemVariables) =>
			OrderService.removeProduct(orderId, itemId),
	});
};
