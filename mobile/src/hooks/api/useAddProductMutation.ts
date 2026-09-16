import useSWRMutation from 'swr/mutation';
import { addProduct } from '../../api/order';
import type { OrderProduct } from '../../store/order-store';

export const useAddProductMutation = ({ orderId }: { orderId: string }) => {
	return useSWRMutation(
		`/order/${orderId}/add/product`,
		async (_, { arg }: { arg: OrderProduct[] }) => {
			return await addProduct({ products: arg, orderId });
		},
	);
};
