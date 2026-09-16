import { useQuery } from '@tanstack/react-query';
import { CategoryService } from '@/api/category-service';

export const useCategories = (enabled: boolean) => {
	return useQuery({
		queryKey: ['categories'],
		queryFn: CategoryService.list,
		enabled,
	});
};
