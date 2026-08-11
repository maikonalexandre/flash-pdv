import stringify from 'fast-json-stable-stringify';
import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

import type { Order } from '../_types/order';

type CurrentOrderProps = Omit<Order, 'origin' | 'operator_id' | 'operator'>;

export type OrderProductOption = {
	id: string;
	name: string;
	price: number;
};

export type OrderProduct = {
	group_key: string;

	id: string;
	name: string;
	description?: string;
	amount: number;
	price: number;
	notes?: string;
	options?: OrderProductOption[];
};

type AddProductInput = Omit<OrderProduct, 'group_key'>;

type OrderStoreActions = {
	setCategoryId: (id: string) => void;
	setCurrentOrder: (order: CurrentOrderProps) => void;
	addProduct: (product: AddProductInput) => void;
	removeProduct: (groupKey: string) => void;
	clearProducts: () => void;
};

type OrderStore = {
	categoryId: string;
	currentOrder: CurrentOrderProps | null;
	products: OrderProduct[];
	actions: OrderStoreActions;
};

const buildProductKey = (product: AddProductInput) => {
	return stringify({
		id: product.id,

		notes: product.notes?.trim() || '',

		options: [...(product.options || [])]
			.sort((a, b) => a.id.localeCompare(b.id))
			.map((o) => o.id),
	});
};

export const useOrderStore = create<OrderStore>()(
	immer((set) => ({
		categoryId: '',

		currentOrder: null,

		products: [],

		actions: {
			setCategoryId: (id) =>
				set((state) => {
					state.categoryId = id;
				}),

			setCurrentOrder: (order) =>
				set((state) => {
					state.currentOrder = order;
				}),

			addProduct: (product) =>
				set((state) => {
					const groupKey = buildProductKey(product);

					const existingProduct = state.products.find(
						(p) => p.group_key === groupKey,
					);

					if (existingProduct) {
						existingProduct.amount += product.amount;

						return;
					}

					state.products.push({
						...product,

						group_key: groupKey,
					});
				}),

			removeProduct: (groupKey) =>
				set((state) => {
					const product = state.products.find((p) => p.group_key === groupKey);

					if (!product) {
						return;
					}

					if (product.amount > 1) {
						product.amount -= 1;

						return;
					}

					state.products = state.products.filter(
						(p) => p.group_key !== groupKey,
					);
				}),

			clearProducts: () =>
				set((state) => {
					state.products = [];
				}),
		},
	})),
);

export const useCategoryId = () => useOrderStore((state) => state.categoryId);

export const useCurrentOrder = () =>
	useOrderStore((state) => state.currentOrder);

export const useOrderStoreActions = () =>
	useOrderStore((state) => state.actions);
