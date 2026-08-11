import useSWRMutation from 'swr/mutation';
import { addProduct } from '../../api/order';
import type { OrderProducts } from '../../store/order-store';

export const useAddProductMutation = ({ orderId }: { orderId: string }) => {
	return useSWRMutation(
		`/order/${orderId}/add/product`,
		async (_, { arg }: { arg: OrderProducts[] }) => {
			return await addProduct({ products: arg, orderId });
		},
	);
};
