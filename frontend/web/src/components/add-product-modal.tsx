import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { ShoppingCart } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/_types/order';
import type { Product } from '@/_types/product';
import type { AddOrderProductInput } from '@/api/order-service';
import { OrderService } from '@/api/order-service';
import { CartLine } from '@/components/order-lines';
import { ProductCategoryFilter } from '@/components/product-category-filter';
import { ProductComplementsForm } from '@/components/product-complements-form';
import { ProductGrid, ProductTile } from '@/components/product-tile';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState, SearchField } from '@/components/workspace';
import { useAddProductsMutation } from '@/hooks/api/useAddProductsMutation';
import { useCategories } from '@/hooks/api/useCategories';
import { useProducts } from '@/hooks/api/useProducts';
import { useDebounce } from '@/hooks/useDebounce';
import { toDecimalCurrency } from '@/utils/currency';

export type CartItem = {
	key: string;
	productId: string;
	name: string;
	description: string;
	unitPrice: number;
	amount: number;
	notes?: string;
	options: { id: string; name: string; price: number }[];
};

export const buildCartItemKey = (
	productId: string,
	notes: string | undefined,
	options: { id: string }[],
) => {
	const optionIds = options
		.map((o) => o.id)
		.sort()
		.join(',');
	return `${productId}::${(notes ?? '').trim()}::${optionIds}`;
};

const cartItemTotal = (item: CartItem) =>
	(item.unitPrice + item.options.reduce((sum, o) => sum + o.price, 0)) *
	item.amount;

type AddProductModalProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	order: Order;
	onOrderUpdated: (order: Order) => void;
};

export const AddProductModal = ({
	open,
	onOpenChange,
	order,
	onOrderUpdated,
}: AddProductModalProps) => {
	const queryClient = useQueryClient();
	const [step, setStep] = useState<'catalog' | 'complements'>('catalog');
	const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
	const [cart, setCart] = useState<CartItem[]>([]);
	const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
	const [searchInput, setSearchInput] = useState('');
	const [search, setSearch] = useState('');

	const debouncedSetSearch = useDebounce(() => setSearch(searchInput), 400);

	const categories = useCategories(open);
	const products = useProducts({ categoryId, name: search, enabled: open });
	const addProductsMutation = useAddProductsMutation();

	const resetState = () => {
		setStep('catalog');
		setSelectedProduct(null);
		setCart([]);
		setCategoryId(undefined);
		setSearchInput('');
		setSearch('');
	};

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen) resetState();
		onOpenChange(nextOpen);
	};

	const handleSelectProduct = (product: Product) => {
		setSelectedProduct(product);
		setStep('complements');
	};

	const handleQuickAdd = (product: Product) => {
		const item: CartItem = {
			key: buildCartItemKey(product.id, undefined, []),
			productId: product.id,
			name: product.name,
			description: product.description,
			unitPrice: product.price,
			amount: 1,
			notes: undefined,
			options: [],
		};
		setCart((prev) => {
			const existingIndex = prev.findIndex((c) => c.key === item.key);
			if (existingIndex === -1) return [...prev, item];
			const next = [...prev];
			next[existingIndex] = {
				...next[existingIndex],
				amount: next[existingIndex].amount + 1,
			};
			return next;
		});
	};

	const handleConfirmComplements = (selection: {
		amount: number;
		notes: string;
		options: { id: string; name: string; price: number }[];
	}) => {
		if (!selectedProduct) return;

		const notes = selection.notes.trim();

		const item: CartItem = {
			key: buildCartItemKey(selectedProduct.id, notes, selection.options),
			productId: selectedProduct.id,
			name: selectedProduct.name,
			description: selectedProduct.description,
			unitPrice: selectedProduct.price,
			amount: selection.amount,
			notes: notes || undefined,
			options: selection.options,
		};

		setCart((prev) => {
			const existingIndex = prev.findIndex((c) => c.key === item.key);
			if (existingIndex === -1) return [...prev, item];
			const next = [...prev];
			next[existingIndex] = {
				...next[existingIndex],
				amount: next[existingIndex].amount + item.amount,
			};
			return next;
		});

		setSelectedProduct(null);
		setStep('catalog');
	};

	const handleIncrementCartItem = (key: string) => {
		setCart((prev) =>
			prev.map((item) =>
				item.key === key ? { ...item, amount: item.amount + 1 } : item,
			),
		);
	};

	const handleDecrementCartItem = (key: string) => {
		setCart((prev) =>
			prev
				.map((item) =>
					item.key === key ? { ...item, amount: item.amount - 1 } : item,
				)
				.filter((item) => item.amount > 0),
		);
	};

	const handleRemoveCartItem = (key: string) => {
		setCart((prev) => prev.filter((item) => item.key !== key));
	};

	const cartTotal = cart.reduce((sum, item) => sum + cartItemTotal(item), 0);
	const cartUnits = cart.reduce((sum, item) => sum + item.amount, 0);
	const quantityByProduct = cart.reduce<Record<string, number>>((map, item) => {
		map[item.productId] = (map[item.productId] ?? 0) + item.amount;
		return map;
	}, {});
	const orderLabel =
		order.type === 'MESA'
			? `mesa ${order.table_number}`
			: order.type === 'COMANDA'
				? `comanda ${order.command_number}`
				: `pedido #${order.number}`;

	const handleConfirmOrder = () => {
		const productsToAdd: AddOrderProductInput[] = cart.map((item) => ({
			id: item.productId,
			name: item.name,
			price: item.unitPrice,
			amount: item.amount,
			description: item.description,
			notes: item.notes ?? '',
			options: item.options,
		}));

		addProductsMutation.mutate(
			{ orderId: order.id, products: productsToAdd },
			{
				onSuccess: async () => {
					// The POST already succeeded and the items are on the order — close
					// and clear the cart immediately so a failure in the refresh below
					// can never leave a stale "Confirmar pedido" button for the operator
					// to double-click into a duplicate submission.
					toast.success('Itens lançados no pedido');
					handleOpenChange(false);
					queryClient.invalidateQueries({ queryKey: ['orders'] });

					try {
						const updatedOrder = await OrderService.getOpenOrder(order);
						if (updatedOrder.data) {
							onOrderUpdated(updatedOrder.data);
						}
					} catch (error) {
						console.error(
							'Failed to refresh order after adding products',
							error,
						);
					}
				},
				onError: (error) => {
					console.error(error);
					if (axios.isAxiosError(error)) {
						toast.error('Não foi possível lançar os itens', {
							description: error.response?.data?.message,
						});
						return;
					}
					toast.error('Não foi possível lançar os itens');
				},
			},
		);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="flex h-[88vh] flex-col gap-0 p-0 sm:max-w-[min(1080px,calc(100%-2rem))]">
				{step === 'catalog' && (
					<div className="flex min-h-0 flex-1">
						<div className="flex min-w-0 flex-1 flex-col gap-4 p-6 pb-0">
							<DialogHeader>
								<DialogTitle>Adicionar itens</DialogTitle>
								<DialogDescription>
									Toque em um produto para lançar 1 unidade na {orderLabel}.
								</DialogDescription>
							</DialogHeader>

							<SearchField
								autoFocus
								placeholder="Buscar produto pelo nome"
								value={searchInput}
								onChange={(e) => {
									setSearchInput(e.target.value);
									debouncedSetSearch();
								}}
							/>

							<ProductCategoryFilter
								categories={categories.data?.data ?? []}
								selectedCategoryId={categoryId}
								onSelect={setCategoryId}
							/>

							<ProductGrid>
								{products.data?.data.map((product) => (
									<ProductTile
										key={product.id}
										product={product}
										quantity={quantityByProduct[product.id]}
										onAdd={handleQuickAdd}
										onCustomize={handleSelectProduct}
									/>
								))}
							</ProductGrid>
						</div>

						<div className="flex w-[340px] shrink-0 flex-col border-l border-line bg-muted">
							<p className="shrink-0 px-5 pt-6 pb-2 font-semibold">
								A lançar
								{cartUnits > 0 && (
									<span className="tabular ml-1.5 font-normal text-muted-foreground">
										({cartUnits})
									</span>
								)}
							</p>
							{cart.length > 0 ? (
								<ul className="scroll-thin min-h-0 flex-1 divide-y divide-line overflow-y-auto px-5">
									{cart.map((item) => (
										<CartLine
											key={item.key}
											name={item.name}
											amount={item.amount}
											total={cartItemTotal(item)}
											options={item.options}
											notes={item.notes}
											onIncrement={() => handleIncrementCartItem(item.key)}
											onDecrement={() => handleDecrementCartItem(item.key)}
											onRemove={() => handleRemoveCartItem(item.key)}
										/>
									))}
								</ul>
							) : (
								<EmptyState
									icon={ShoppingCart}
									title="Nada para lançar"
									description="Os produtos escolhidos aparecem aqui antes de ir para o pedido."
								/>
							)}
							<div className="shrink-0 border-t border-line p-5">
								<Button
									type="button"
									size="lg"
									className="w-full justify-between"
									disabled={!cart.length || addProductsMutation.isPending}
									onClick={handleConfirmOrder}
								>
									Lançar no pedido
									<span className="tabular">
										{toDecimalCurrency(cartTotal)}
									</span>
								</Button>
							</div>
						</div>
					</div>
				)}

				{step === 'complements' && selectedProduct && (
					<div className="mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col gap-4 p-6">
						<DialogHeader>
							<DialogTitle>Opções do produto</DialogTitle>
							<DialogDescription>
								Escolha as opções, a quantidade e anote observações.
							</DialogDescription>
						</DialogHeader>
						<div className="flex min-h-0 flex-1 flex-col">
							<ProductComplementsForm
								product={selectedProduct}
								onCancel={() => {
									setSelectedProduct(null);
									setStep('catalog');
								}}
								onConfirm={handleConfirmComplements}
							/>
						</div>
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
};
