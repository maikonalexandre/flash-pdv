import { useMutation } from '@tanstack/react-query';
import { OrderService } from '@/api/order-service';

export const useCancelOrderMutation = () => {
	return useMutation({
		mutationFn: (orderId: string) => OrderService.cancelOrder(orderId),
	});
};
