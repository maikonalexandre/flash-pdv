import { useMutation } from '@tanstack/react-query';
import type { AdvanceableStatus } from '@/api/order-service';
import { OrderService } from '@/api/order-service';

type AdvanceOrderStatusVariables = {
	orderId: string;
	targetStatus: AdvanceableStatus;
};

export const useAdvanceOrderStatusMutation = () => {
	return useMutation({
		mutationFn: ({ orderId, targetStatus }: AdvanceOrderStatusVariables) =>
			OrderService.advanceOrderStatus(orderId, targetStatus),
	});
};
