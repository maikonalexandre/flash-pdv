import { useQuery } from '@tanstack/react-query';
import { OptionCategoryService } from '@/api/option-category-service';
import { OptionService } from '@/api/option-service';

export const useOptionCategories = (enabled: boolean) =>
	useQuery({
		queryKey: ['option-categories'],
		queryFn: OptionCategoryService.list,
		enabled,
	});

export const useOptions = ({
	categoryId,
	name,
	enabled,
}: {
	categoryId?: string;
	name?: string;
	enabled: boolean;
}) =>
	useQuery({
		queryKey: ['options', { categoryId, name }],
		queryFn: () => OptionService.list({ categoryId, name }),
		enabled,
	});
