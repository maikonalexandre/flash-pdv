import { useMutation } from '@tanstack/react-query';
import type { CloseOrderInput } from '@/api/order-service';
import { OrderService } from '@/api/order-service';

type CloseOrderVariables = {
	orderId: string;
	input: CloseOrderInput;
};

export const useCloseOrderMutation = () => {
	return useMutation({
		mutationFn: ({ orderId, input }: CloseOrderVariables) =>
			OrderService.closeOrder(orderId, input),
	});
};
