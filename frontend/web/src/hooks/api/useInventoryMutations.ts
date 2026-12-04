import {
	type QueryClient,
	useMutation,
	useQueryClient,
} from '@tanstack/react-query';
import {
	CategoryService,
	type CreateCategoryInput,
} from '@/api/category-service';
import { CommandService } from '@/api/command-service';
import {
	type CreateOptionCategoryInput,
	OptionCategoryService,
} from '@/api/option-category-service';
import {
	type CreateOptionInput,
	OptionService,
	type SaveOptionInput,
} from '@/api/option-service';
import { type CreateProductInput, ProductService } from '@/api/product-service';
import { TableService } from '@/api/table-service';

/** Mesas e comandas share the same shape: numbered spots. */
export type SpotKind = 'table' | 'command';

const spotService = (kind: SpotKind) =>
	kind === 'table' ? TableService : CommandService;

const spotQueryKey = (kind: SpotKind) =>
	kind === 'table' ? ['tables'] : ['commands'];

export const useCreateSpotsMutation = (kind: SpotKind) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: async (numbers: number[]) => {
			if (numbers.length === 1) {
				await spotService(kind).create(numbers[0]);
				return;
			}
			await spotService(kind).createBatch(numbers);
		},
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: spotQueryKey(kind) }),
	});
};

export const useRemoveSpotMutation = (kind: SpotKind) => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => spotService(kind).remove(id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: spotQueryKey(kind) }),
	});
};

export const useCreateCategoryMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateCategoryInput) => CategoryService.create(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ['categories'] }),
	});
};

export const useRemoveCategoryMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => CategoryService.remove(id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ['categories'] }),
	});
};

/** Products embed option prices and options list where they are used, so a
 * change on either side refreshes both. */
const refreshCatalog = (queryClient: QueryClient) =>
	Promise.all([
		queryClient.invalidateQueries({ queryKey: ['products'] }),
		queryClient.invalidateQueries({ queryKey: ['options'] }),
	]);

export const useCreateProductMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateProductInput) => ProductService.create(input),
		onSuccess: () => refreshCatalog(queryClient),
	});
};

export const useUpdateProductMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }: { id: string; input: CreateProductInput }) =>
			ProductService.update(id, input),
		onSuccess: () => refreshCatalog(queryClient),
	});
};

export const useRemoveProductMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => ProductService.remove(id),
		onSuccess: () => refreshCatalog(queryClient),
	});
};

export const useCreateOptionCategoryMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateOptionCategoryInput) =>
			OptionCategoryService.create(input),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ['option-categories'] }),
	});
};

export const useRemoveOptionCategoryMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => OptionCategoryService.remove(id),
		onSuccess: () =>
			queryClient.invalidateQueries({ queryKey: ['option-categories'] }),
	});
};

export const useCreateOptionMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (input: CreateOptionInput) => OptionService.create(input),
		onSuccess: () => refreshCatalog(queryClient),
	});
};

export const useUpdateOptionMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: ({ id, input }: { id: string; input: SaveOptionInput }) =>
			OptionService.update(id, input),
		onSuccess: () => refreshCatalog(queryClient),
	});
};

export const useRemoveOptionMutation = () => {
	const queryClient = useQueryClient();
	return useMutation({
		mutationFn: (id: string) => OptionService.remove(id),
		onSuccess: () => refreshCatalog(queryClient),
	});
};
