import axios from 'axios';
import { Banknote, CreditCard, QrCode, ShoppingCart } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Order, PaymentMethod } from '@/_types/order';
import type { Product } from '@/_types/product';
import { OrderService } from '@/api/order-service';
import {
	buildCartItemKey,
	type CartItem,
} from '@/components/add-product-modal';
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
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupText,
} from '@/components/ui/input-group';
import {
	EmptyState,
	Panel,
	SearchField,
	Workspace,
} from '@/components/workspace';
import { useCategories } from '@/hooks/api/useCategories';
import { useProducts } from '@/hooks/api/useProducts';
import { useConfirmation } from '@/hooks/useConfirmation';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';

const cartItemTotal = (item: CartItem) =>
	(item.unitPrice + item.options.reduce((sum, o) => sum + o.price, 0)) *
	item.amount;

const PAYMENT_METHODS: {
	value: PaymentMethod;
	label: string;
	icon: typeof Banknote;
}[] = [
	{ value: 'PIX', label: 'Pix', icon: QrCode },
	{ value: 'DINHEIRO', label: 'Dinheiro', icon: Banknote },
	{ value: 'CARTAO_CREDITO', label: 'Crédito', icon: CreditCard },
	{ value: 'CARTAO_DEBITO', label: 'Débito', icon: CreditCard },
];

const formatCentsToBRL = (cents: number) =>
	(cents / 100).toLocaleString('pt-BR', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});

const CurrencyInput = ({
	value,
	onChange,
	...props
}: Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
	value: number;
	onChange: (cents: number) => void;
}) => (
	<InputGroup>
		<InputGroupAddon>
			<InputGroupText>R$</InputGroupText>
		</InputGroupAddon>
		<InputGroupInput
			{...props}
			className="tabular text-base font-semibold"
			type="text"
			inputMode="numeric"
			value={formatCentsToBRL(value)}
			onChange={(e) => {
				const digitsOnly = e.target.value.replace(/\D/g, '');
				onChange(digitsOnly ? Number.parseInt(digitsOnly, 10) : 0);
			}}
		/>
	</InputGroup>
);

export const Ticket = () => {
	const [cart, setCart] = useState<CartItem[]>([]);
	const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
	const [searchInput, setSearchInput] = useState('');
	const [search, setSearch] = useState('');
	const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

	const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('PIX');
	const [amountReceived, setAmountReceived] = useState(0);
	const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
	const [isCancelling, setIsCancelling] = useState(false);
	// Set once the backend order is created for this sale; kept around across a
	// failed close so a retry re-closes the same order instead of creating a
	// duplicate. While set, the cart is frozen — its items are what the
	// created order was billed with, so local edits would desync the total.
	const [pendingOrder, setPendingOrder] = useState<Order | null>(null);

	const { requestConfirmation } = useConfirmation();
	const debouncedSetSearch = useDebounce(() => setSearch(searchInput), 400);

	const categories = useCategories(true);
	const products = useProducts({ categoryId, name: search, enabled: true });

	const cartLocked = pendingOrder !== null;
	const cartTotal = cart.reduce((sum, item) => sum + cartItemTotal(item), 0);
	const cartUnits = cart.reduce((sum, item) => sum + item.amount, 0);
	const saleTotal = pendingOrder?.total_price ?? cartTotal;
	const change = paymentMethod === 'DINHEIRO' ? amountReceived - saleTotal : 0;

	// Sums every cart line for a product (regardless of options/notes), so the
	// badge reflects the total units of that product in the cart.
	const cartQuantityByProduct = cart.reduce<Record<string, number>>(
		(map, item) => {
			map[item.productId] = (map[item.productId] ?? 0) + item.amount;
			return map;
		},
		{},
	);

	// Merges into a matching cart line (same product + notes + options) instead
	// of adding a duplicate one, so a quick add and a customized add of the
	// same combination land on a single line.
	const addToCart = (item: CartItem) => {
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
	};

	const handleQuickAddProduct = (product: Product) => {
		if (cartLocked) return;
		addToCart({
			key: buildCartItemKey(product.id, undefined, []),
			productId: product.id,
			name: product.name,
			description: product.description,
			unitPrice: product.price,
			amount: 1,
			notes: undefined,
			options: [],
		});
	};

	const handleOpenComplements = (product: Product) => {
		if (cartLocked) return;
		setSelectedProduct(product);
	};

	const handleConfirmComplements = (selection: {
		amount: number;
		notes: string;
		options: { id: string; name: string; price: number }[];
	}) => {
		if (!selectedProduct) return;

		const notes = selection.notes.trim();

		addToCart({
			key: buildCartItemKey(selectedProduct.id, notes, selection.options),
			productId: selectedProduct.id,
			name: selectedProduct.name,
			description: selectedProduct.description,
			unitPrice: selectedProduct.price,
			amount: selection.amount,
			notes: notes || undefined,
			options: selection.options,
		});

		setSelectedProduct(null);
	};

	const handleIncrementCartItem = (key: string) => {
		if (cartLocked) return;
		setCart((prev) =>
			prev.map((item) =>
				item.key === key ? { ...item, amount: item.amount + 1 } : item,
			),
		);
	};

	const handleDecrementCartItem = (key: string) => {
		if (cartLocked) return;
		setCart((prev) =>
			prev
				.map((item) =>
					item.key === key ? { ...item, amount: item.amount - 1 } : item,
				)
				.filter((item) => item.amount > 0),
		);
	};

	const handleRemoveCartItem = (key: string) => {
		if (cartLocked) return;
		setCart((prev) => prev.filter((item) => item.key !== key));
	};

	const resetAfterSale = () => {
		setCart([]);
		setPendingOrder(null);
		setPaymentMethod('PIX');
		setAmountReceived(0);
	};

	const handleCancelPurchase = async () => {
		if (!pendingOrder) {
			resetAfterSale();
			return;
		}

		setIsCancelling(true);
		try {
			await OrderService.cancelOrder(pendingOrder.id);
			resetAfterSale();
		} catch (error) {
			console.error('Failed to cancel pending ticket order', error);
			toast.error('Não foi possível cancelar a venda. Tente novamente.');
		} finally {
			setIsCancelling(false);
		}
	};

	const handleConfirmPayment = async () => {
		setIsSubmittingPayment(true);
		try {
			let order = pendingOrder;

			if (!order) {
				const created = await OrderService.createOrder({
					type: 'BALCAO',
					priority: 'NORMAL',
					service_tax: 0,
					products: cart.map((item) => ({
						id: item.productId,
						name: item.name,
						price: item.unitPrice,
						amount: item.amount,
						description: item.description,
						notes: item.notes ?? '',
						options: item.options,
					})),
				});

				order = created.data;
				setPendingOrder(order);
			}

			await OrderService.closeOrder(order.id, {
				payments: [
					{
						method: paymentMethod,
						amount: order.total_price,
						amount_received:
							paymentMethod === 'DINHEIRO' ? amountReceived : undefined,
					},
				],
			});

			toast.success('Venda finalizada');
			resetAfterSale();
		} catch (error) {
			console.error(error);
			if (axios.isAxiosError(error)) {
				toast.error('Não foi possível finalizar a venda', {
					description: error.response?.data?.message,
				});
			} else {
				toast.error('Não foi possível finalizar a venda');
			}
		} finally {
			setIsSubmittingPayment(false);
		}
	};

	const quickCashOptions = [1000, 2000, 5000, 10000]
		.map((bill) => Math.ceil(saleTotal / bill) * bill)
		.filter((value, i, all) => value > saleTotal && all.indexOf(value) === i)
		.slice(0, 3);

	const confirmCancelPurchase = async () => {
		const action = await requestConfirmation({
			title: 'Cancelar a venda?',
			description: 'Os itens do carrinho são descartados.',
			confirmLabel: 'Cancelar venda',
			tone: 'danger',
		});
		if (action === 'confirmed') handleCancelPurchase();
	};

	return (
		<Workspace
			aside={
				<Panel>
					<header className="flex shrink-0 items-baseline justify-between border-b border-line px-5 pt-5 pb-4">
						<h2 className="figure text-2xl font-bold leading-tight">
							Venda no balcão
						</h2>
						{cartUnits > 0 && (
							<span className="tabular text-[13px] text-muted-foreground">
								{cartUnits} {cartUnits === 1 ? 'item' : 'itens'}
							</span>
						)}
					</header>

					{cartLocked && (
						<p className="mx-5 mt-4 shrink-0 rounded-lg bg-busy-soft px-3 py-2.5 text-[13px] leading-snug text-busy-ink">
							O pagamento ainda não foi confirmado. O carrinho fica travado até
							você finalizar ou cancelar a venda.
						</p>
					)}

					{cart.length ? (
						<ul className="scroll-thin min-h-0 flex-1 divide-y divide-line overflow-y-auto px-5">
							{cart.map((item) => (
								<CartLine
									key={item.key}
									name={item.name}
									amount={item.amount}
									total={cartItemTotal(item)}
									options={item.options}
									notes={item.notes}
									disabled={cartLocked}
									onIncrement={() => handleIncrementCartItem(item.key)}
									onDecrement={() => handleDecrementCartItem(item.key)}
									onRemove={() => handleRemoveCartItem(item.key)}
								/>
							))}
						</ul>
					) : (
						<EmptyState
							icon={ShoppingCart}
							title="Carrinho vazio"
							description="Toque nos produtos ao lado para começar a venda."
						/>
					)}

					<footer className="shrink-0 border-t border-line bg-muted px-5 pt-4 pb-5">
						<div className="flex items-baseline justify-between">
							<span className="font-semibold">Total</span>
							<span className="figure text-[28px] font-bold leading-none">
								{toDecimalCurrency(saleTotal)}
							</span>
						</div>

						{cart.length > 0 && (
							<div className="mt-4">
								<fieldset className="grid grid-cols-4 gap-1.5">
									<legend className="sr-only">Forma de pagamento</legend>
									{PAYMENT_METHODS.map((m) => {
										const selected = paymentMethod === m.value;
										return (
											<button
												key={m.value}
												type="button"
												aria-pressed={selected}
												disabled={cartLocked}
												onClick={() => setPaymentMethod(m.value)}
												className={cn(
													'flex h-14 flex-col items-center justify-center gap-1 rounded-lg border text-[13px] font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50',
													selected
														? 'border-primary bg-white text-primary shadow-[inset_0_0_0_1px_var(--primary)]'
														: 'border-line bg-white text-ink hover:border-[#bcc4b9]',
												)}
											>
												<m.icon size={18} />
												{m.label}
											</button>
										);
									})}
								</fieldset>

								{paymentMethod === 'DINHEIRO' && (
									<div className="mt-3 flex flex-col gap-2">
										<div className="flex gap-1.5">
											<div className="min-w-0 flex-1">
												<CurrencyInput
													value={amountReceived}
													onChange={setAmountReceived}
													aria-label="Valor recebido"
												/>
											</div>
											<Button
												type="button"
												variant="outline"
												className="px-3"
												disabled={cartLocked}
												onClick={() => setAmountReceived(saleTotal)}
											>
												Exato
											</Button>
											{quickCashOptions.map((value) => (
												<Button
													key={value}
													type="button"
													variant="outline"
													className="tabular px-2.5"
													disabled={cartLocked}
													onClick={() => setAmountReceived(value)}
												>
													{value / 100}
												</Button>
											))}
										</div>
										{amountReceived > 0 && (
											<div
												className={cn(
													'flex items-baseline justify-between rounded-lg px-3 py-2',
													change >= 0
														? 'bg-primary/10 text-primary'
														: 'bg-busy-soft text-busy-ink',
												)}
											>
												<span className="text-sm font-medium">
													{change >= 0 ? 'Troco' : 'Faltam'}
												</span>
												<span className="figure text-xl font-bold">
													{toDecimalCurrency(Math.abs(change))}
												</span>
											</div>
										)}
									</div>
								)}
							</div>
						)}

						<div className="mt-4 flex gap-2">
							<Button
								type="button"
								variant="ghost-danger"
								size="lg"
								className="px-4"
								disabled={
									(!cart.length && !pendingOrder) ||
									isCancelling ||
									isSubmittingPayment
								}
								onClick={confirmCancelPurchase}
							>
								Cancelar venda
							</Button>
							<Button
								type="button"
								size="lg"
								className="flex-1 justify-between"
								disabled={
									!cart.length ||
									isSubmittingPayment ||
									(paymentMethod === 'DINHEIRO' && change < 0)
								}
								onClick={handleConfirmPayment}
							>
								Finalizar venda
								<span className="tabular">{toDecimalCurrency(saleTotal)}</span>
							</Button>
						</div>
					</footer>
				</Panel>
			}
		>
			<SearchField
				autoFocus
				placeholder="Buscar produto pelo nome"
				value={searchInput}
				onChange={(e) => {
					setSearchInput(e.target.value);
					debouncedSetSearch();
				}}
			/>

			<div className="mt-4 shrink-0">
				<ProductCategoryFilter
					categories={categories.data?.data ?? []}
					selectedCategoryId={categoryId}
					onSelect={setCategoryId}
				/>
			</div>

			<ProductGrid>
				{products.data?.data.map((product) => (
					<ProductTile
						key={product.id}
						product={product}
						quantity={cartQuantityByProduct[product.id]}
						disabled={cartLocked}
						onAdd={handleQuickAddProduct}
						onCustomize={handleOpenComplements}
					/>
				))}
			</ProductGrid>

			<Dialog
				open={!!selectedProduct}
				onOpenChange={(open) => {
					if (!open) setSelectedProduct(null);
				}}
			>
				<DialogContent className="flex max-h-[88vh] flex-col sm:max-w-xl">
					{selectedProduct && (
						<>
							<DialogHeader>
								<DialogTitle>Opções do produto</DialogTitle>
								<DialogDescription>
									Escolha as opções, a quantidade e anote observações.
								</DialogDescription>
							</DialogHeader>
							<div className="flex min-h-0 flex-1 flex-col">
								<ProductComplementsForm
									product={selectedProduct}
									onCancel={() => setSelectedProduct(null)}
									onConfirm={handleConfirmComplements}
								/>
							</div>
						</>
					)}
				</DialogContent>
			</Dialog>
		</Workspace>
	);
};
