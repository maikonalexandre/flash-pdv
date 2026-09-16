import { useMutation } from '@tanstack/react-query';
import type { UpdateDeliveryInfoInput } from '@/api/order-service';
import { OrderService } from '@/api/order-service';

type UpdateDeliveryInfoVariables = {
	orderId: string;
	input: UpdateDeliveryInfoInput;
};

export const useUpdateDeliveryInfoMutation = () => {
	return useMutation({
		mutationFn: ({ orderId, input }: UpdateDeliveryInfoVariables) =>
			OrderService.updateDeliveryInfo(orderId, input),
	});
};
