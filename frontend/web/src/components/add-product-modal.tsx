import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Minus, Plus, Search, ShoppingCart, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Order } from '@/_types/order';
import type { Product } from '@/_types/product';
import type { AddOrderProductInput } from '@/api/order-service';
import { OrderService } from '@/api/order-service';
import { ProductCategoryFilter } from '@/components/product-category-filter';
import { ProductComplementsForm } from '@/components/product-complements-form';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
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
	orderId: string;
	tableNumber: number;
	onOrderUpdated: (order: Order) => void;
};

export const AddProductModal = ({
	open,
	onOpenChange,
	orderId,
	tableNumber,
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
			{ orderId, products: productsToAdd },
			{
				onSuccess: async () => {
					// The POST already succeeded and the items are on the order — close
					// and clear the cart immediately so a failure in the refresh below
					// can never leave a stale "Confirmar pedido" button for the operator
					// to double-click into a duplicate submission.
					toast.success('Itens adicionados ao pedido!');
					handleOpenChange(false);
					queryClient.invalidateQueries({ queryKey: ['orders'] });

					try {
						const updatedOrder =
							await OrderService.getOrderByTableNumber(tableNumber);
						if (updatedOrder.data[0]) {
							onOrderUpdated(updatedOrder.data[0]);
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
						toast.error('Erro ao adicionar itens ao pedido', {
							description: error.response?.data?.message,
						});
						return;
					}
					toast.error('Erro ao adicionar itens ao pedido');
				},
			},
		);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-3xl h-[80vh] flex flex-col">
				{step === 'catalog' && (
					<>
						<DialogHeader>
							<DialogTitle>Adicionar item</DialogTitle>
							<DialogDescription>
								Escolha um produto para adicionar ao pedido.
							</DialogDescription>
						</DialogHeader>

						<div className="flex items-center gap-2 bg-zinc-50 rounded-lg px-3 py-2">
							<Search size={16} className="text-zinc-400" />
							<input
								placeholder="Buscar produto..."
								className="bg-transparent border-none focus:outline-none text-sm w-full"
								value={searchInput}
								onChange={(e) => {
									setSearchInput(e.target.value);
									debouncedSetSearch();
								}}
							/>
						</div>

						<ProductCategoryFilter
							categories={categories.data?.data ?? []}
							selectedCategoryId={categoryId}
							onSelect={setCategoryId}
						/>

						<div className="grid grid-cols-3 gap-3 flex-1 min-h-0 overflow-y-auto content-start">
							{products.data?.data.map((product) => (
								<button
									key={product.id}
									type="button"
									onClick={() => handleSelectProduct(product)}
									className="text-left rounded-lg border p-3 hover:bg-zinc-50"
								>
									<p className="font-medium">{product.name}</p>
									<p className="text-sm text-zinc-500">
										{toDecimalCurrency(product.price)}
									</p>
								</button>
							))}
						</div>

						{cart.length > 0 && (
							<div className="border-t pt-3 shrink-0">
								<p className="flex items-center gap-2 font-medium mb-2">
									<ShoppingCart size={16} className="text-zinc-500" />
									Carrinho
								</p>
								<div className="flex flex-col gap-2 max-h-40 overflow-y-auto">
									{cart.map((item) => (
										<div
											key={item.key}
											className="flex items-center justify-between gap-2 text-sm"
										>
											<div>
												<p>{item.name}</p>
												{item.options.map((o) => (
													<p key={o.id} className="text-xs text-zinc-400">
														- {o.name}
													</p>
												))}
											</div>
											<div className="flex items-center gap-2">
												<Button
													type="button"
													variant="outline"
													size="icon-xs"
													onClick={() => handleDecrementCartItem(item.key)}
												>
													<Minus size={12} />
												</Button>
												<span className="w-4 text-center">{item.amount}</span>
												<Button
													type="button"
													variant="outline"
													size="icon-xs"
													onClick={() => handleIncrementCartItem(item.key)}
												>
													<Plus size={12} />
												</Button>
												<Button
													type="button"
													variant="ghost"
													size="icon-xs"
													onClick={() => handleRemoveCartItem(item.key)}
												>
													<X size={12} />
												</Button>
											</div>
										</div>
									))}
								</div>

								<Button
									type="button"
									className="w-full mt-3"
									disabled={addProductsMutation.isPending}
									onClick={handleConfirmOrder}
								>
									Confirmar pedido ({toDecimalCurrency(cartTotal)})
								</Button>
							</div>
						)}
					</>
				)}

				{step === 'complements' && selectedProduct && (
					<>
						<DialogHeader>
							<DialogTitle>Complementos</DialogTitle>
							<DialogDescription>
								Selecione os complementos e a quantidade.
							</DialogDescription>
						</DialogHeader>
						<div className="flex-1 min-h-0 flex flex-col">
							<ProductComplementsForm
								product={selectedProduct}
								onCancel={() => {
									setSelectedProduct(null);
									setStep('catalog');
								}}
								onConfirm={handleConfirmComplements}
							/>
						</div>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
};
