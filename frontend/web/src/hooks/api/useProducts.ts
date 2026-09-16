import { useQuery } from '@tanstack/react-query';
import { ProductService } from '@/api/product-service';

type UseProductsParams = {
	categoryId?: string;
	name?: string;
	enabled: boolean;
};

export const useProducts = ({ categoryId, name, enabled }: UseProductsParams) => {
	return useQuery({
		queryKey: ['products', { categoryId, name }],
		queryFn: () => ProductService.list({ categoryId, name }),
		enabled,
	});
};
