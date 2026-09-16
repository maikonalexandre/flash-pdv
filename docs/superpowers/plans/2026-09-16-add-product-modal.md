# Add Product Modal (Desktop Frontend) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a user click "Adicionar item" on the desktop Mesa order view to open a modal where they browse products (filtered by category or search), pick complements/quantity/notes per product, build a multi-product cart, and submit it all to the backend in one call.

**Architecture:** A single `AddProductModal` (Radix `Dialog`) with two internal steps — a catalog step (category filter + search + product grid + cart list) and a complements step (modifier groups + quantity + notes for one product). The cart lives in the modal's local React state only; nothing is sent to the backend until "Confirmar pedido". A new data layer (`api/`, `hooks/api/`, `_types/`) mirrors the existing `table-service.ts`/`order-service.ts` conventions and the domain logic already proven in `mobile/src/screens/order/*`.

**Tech Stack:** React + TypeScript, `@tanstack/react-query` (`useQuery`/`useMutation`), `axios` (via the existing `api` client in `config/axios.ts`), Radix UI primitives from `components/ui/`, Tailwind (Biome-formatted, tabs/single quotes).

**Spec:** `docs/superpowers/specs/2026-09-16-add-product-modal-design.md`

## Global Constraints

- Mesa flow only — do not touch `pages/order/command/index.tsx`.
- No backend changes — `POST /order/{orderId}/add/products` and its `OrderProductInput`/`AddOrderProduct` DTOs already support everything needed (see `backend/src/dto/order_dto.go`).
- `min_selections` on a modifier group is informational only — never block "Adicionar ao carrinho" or "Confirmar pedido" on it (matches mobile).
- No new global store — the cart is local state inside `AddProductModal`, discarded on close without confirming.
- The desktop frontend has no test framework configured. Every task's verification is: `cd frontend/web && npx tsc --noEmit` (or `npm run build`), `npx biome check .`, and a manual check in `npm run dev` (or `wails dev` from `frontend/`) against a running local backend (`cd backend && docker-compose up -d && go run main.go`).
- Follow existing conventions exactly: tabs, single quotes, `@/`-aliased imports, `APIResponse<T>` wrapper on every API response, `OrderService`-style default-export-free named objects (`export const XService = { ... }`).

---

### Task 1: Data layer — types, API services, React Query hooks

**Files:**
- Create: `frontend/web/src/_types/category.ts`
- Create: `frontend/web/src/api/category-service.ts`
- Create: `frontend/web/src/api/product-service.ts`
- Modify: `frontend/web/src/api/order-service.ts`
- Create: `frontend/web/src/hooks/api/useCategories.ts`
- Create: `frontend/web/src/hooks/api/useProducts.ts`
- Create: `frontend/web/src/hooks/api/useAddProductsMutation.ts`

**Interfaces:**
- Produces: `Category { id: string; name: string; description: string }` (`_types/category.ts`).
- Produces: `CategoryService.list(): Promise<APIResponse<Category[]>>`.
- Produces: `ProductService.list({ categoryId?, name? }): Promise<APIResponse<Product[]>>` (uses existing `Product` from `_types/product.ts`).
- Produces: `AddOrderProductOption { id: string; name: string; price: number }` and `AddOrderProductInput { id: string; name: string; price: number; amount: number; description: string; notes: string; options: AddOrderProductOption[] }` (`api/order-service.ts`), plus `OrderService.addProducts(orderId: string, products: AddOrderProductInput[]): Promise<unknown>`.
- Produces: `useCategories(enabled: boolean)` → `UseQueryResult<APIResponse<Category[]>>`.
- Produces: `useProducts({ categoryId?, name?, enabled }: { categoryId?: string; name?: string; enabled: boolean })` → `UseQueryResult<APIResponse<Product[]>>`.
- Produces: `useAddProductsMutation()` → `UseMutationResult` whose `mutate`/`mutateAsync` takes `{ orderId: string; products: AddOrderProductInput[] }`.

- [ ] **Step 1: Create the `Category` type**

`frontend/web/src/_types/category.ts`:

```ts
export interface Category {
	id: string;
	name: string;
	description: string;
}
```

- [ ] **Step 2: Create `CategoryService`**

`frontend/web/src/api/category-service.ts`:

```ts
import type { APIResponse } from '@/_types/api';
import type { Category } from '@/_types/category';
import { api } from '@/config/axios';

const list = async () => {
	const response = await api.get<APIResponse<Category[]>>('/categories');
	return response.data;
};

export const CategoryService = { list };
```

- [ ] **Step 3: Create `ProductService`**

`frontend/web/src/api/product-service.ts`:

```ts
import type { APIResponse } from '@/_types/api';
import type { Product } from '@/_types/product';
import { api } from '@/config/axios';

type ProductListFilters = {
	categoryId?: string;
	name?: string;
};

const list = async ({ categoryId, name }: ProductListFilters) => {
	const response = await api.get<APIResponse<Product[]>>('/product/list', {
		params: {
			category_id: categoryId,
			name,
		},
	});
	return response.data;
};

export const ProductService = { list };
```

- [ ] **Step 4: Add `addProducts` to `OrderService`**

Replace the full contents of `frontend/web/src/api/order-service.ts`:

```ts
import type { APIResponse } from '@/_types/api';
import type { Order } from '@/_types/order';
import { api } from '@/config/axios';

const getOrderByTableNumber = async (tableNumber: string | number) => {
	const response = await api.get<APIResponse<Order[]>>(`/order/list`, {
		params: {
			table_number: tableNumber,
			status: 'ABERTO',
		},
	});

	return response.data;
};

type OrderListFilters = {
	tableNumber?: number;
	status?: string;
	type?: 'MESA' | 'DELIVERY';
};

export const list = async ({ tableNumber, status, type }: OrderListFilters) => {
	const response = await api.get<APIResponse<Order[]>>('/order/list', {
		params: {
			table_number: tableNumber,
			status,
			type,
		},
	});
	return response.data;
};

type CreateOrderProps = {
	type: 'MESA' | 'COMANDA';
	priority: 'NORMAL';
	table_number?: number;
	service_tax?: number;
};

const createOrder = async ({
	type,
	priority,
	table_number,
	service_tax,
}: CreateOrderProps) => {
	const response = await api.post('/order', {
		type,
		priority,
		table_number,
		service_tax,
	});

	return response.data;
};

export type AddOrderProductOption = {
	id: string;
	name: string;
	price: number;
};

export type AddOrderProductInput = {
	id: string;
	name: string;
	price: number;
	amount: number;
	description: string;
	notes: string;
	options: AddOrderProductOption[];
};

const addProducts = async (
	orderId: string,
	products: AddOrderProductInput[],
) => {
	const response = await api.post(`/order/${orderId}/add/products`, {
		products,
	});

	return response.data;
};

export const OrderService = {
	list,
	createOrder,
	getOrderByTableNumber,
	addProducts,
};
```

- [ ] **Step 5: Create `useCategories`**

`frontend/web/src/hooks/api/useCategories.ts`:

```ts
import { useQuery } from '@tanstack/react-query';
import { CategoryService } from '@/api/category-service';

export const useCategories = (enabled: boolean) => {
	return useQuery({
		queryKey: ['categories'],
		queryFn: CategoryService.list,
		enabled,
	});
};
```

- [ ] **Step 6: Create `useProducts`**

`frontend/web/src/hooks/api/useProducts.ts`:

```ts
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
```

- [ ] **Step 7: Create `useAddProductsMutation`**

`frontend/web/src/hooks/api/useAddProductsMutation.ts`:

```ts
import { useMutation } from '@tanstack/react-query';
import type { AddOrderProductInput } from '@/api/order-service';
import { OrderService } from '@/api/order-service';

type AddProductsVariables = {
	orderId: string;
	products: AddOrderProductInput[];
};

export const useAddProductsMutation = () => {
	return useMutation({
		mutationFn: ({ orderId, products }: AddProductsVariables) =>
			OrderService.addProducts(orderId, products),
	});
};
```

- [ ] **Step 8: Verify**

Run:
```bash
cd frontend/web
npx tsc --noEmit
npx biome check .
```
Expected: both commands exit 0. There is no runtime behavior to check yet (nothing calls this code until Task 2).

- [ ] **Step 9: Commit**

```bash
git add frontend/web/src/_types/category.ts frontend/web/src/api/category-service.ts frontend/web/src/api/product-service.ts frontend/web/src/api/order-service.ts frontend/web/src/hooks/api/useCategories.ts frontend/web/src/hooks/api/useProducts.ts frontend/web/src/hooks/api/useAddProductsMutation.ts
git commit -m "feat: add product/category data layer for desktop order flow"
```

---

### Task 2: Add-product modal (catalog, complements, cart) and Mesa integration

**Files:**
- Create: `frontend/web/src/components/product-category-filter.tsx`
- Create: `frontend/web/src/components/product-complements-form.tsx`
- Create: `frontend/web/src/components/add-product-modal.tsx`
- Modify: `frontend/web/src/components/order-view.tsx`
- Modify: `frontend/web/src/pages/order/table/index.tsx`

**Interfaces:**
- Consumes: `useCategories(enabled)`, `useProducts({categoryId, name, enabled})`, `useAddProductsMutation()`, `OrderService.getOrderByTableNumber`, `AddOrderProductInput` (all from Task 1). `Product`/`Modifier`/`Option` from `_types/product.ts`. `Order` from `_types/order.ts`. `Dialog`/`DialogContent`/`DialogHeader`/`DialogTitle` from `components/ui/dialog.tsx`, `Button` from `components/ui/button.tsx`, `Checkbox` from `components/ui/checkbox.tsx`, `Textarea` from `components/ui/textarea.tsx`, `cn` from `lib/utils.ts`, `toDecimalCurrency` from `utils/currency.ts`, `queryClient` from `config/react-query.ts`, `useDebounce` from `hooks/useDebounce.tsx`.
- Produces: `ProductCategoryFilter({ categories, selectedCategoryId, onSelect })`.
- Produces: `ProductComplementsForm({ product, onCancel, onConfirm })` where `onConfirm(selection: { amount: number; notes: string; options: { id: string; name: string; price: number }[] })`.
- Produces: `AddProductModal({ open, onOpenChange, orderId, tableNumber, onOrderUpdated })`, and exported `CartItem` type + `buildCartItemKey(productId, notes, options)` helper.
- Produces: `OrderView({ order, onOrderUpdated })` (adds `onOrderUpdated: (order: Order) => void` to its existing `{ order }` prop).

- [ ] **Step 1: Create `ProductCategoryFilter`**

`frontend/web/src/components/product-category-filter.tsx`:

```tsx
import { cn } from '@/lib/utils';
import type { Category } from '@/_types/category';

type ProductCategoryFilterProps = {
	categories: Category[];
	selectedCategoryId: string | undefined;
	onSelect: (categoryId: string | undefined) => void;
};

export const ProductCategoryFilter = ({
	categories,
	selectedCategoryId,
	onSelect,
}: ProductCategoryFilterProps) => {
	return (
		<div className="flex gap-2 overflow-x-auto pb-2">
			<button
				type="button"
				onClick={() => onSelect(undefined)}
				className={cn(
					'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium shadow',
					selectedCategoryId === undefined
						? 'bg-blue-500 text-white'
						: 'bg-white text-zinc-600',
				)}
			>
				Todas
			</button>
			{categories.map((category) => (
				<button
					key={category.id}
					type="button"
					onClick={() => onSelect(category.id)}
					className={cn(
						'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium shadow',
						selectedCategoryId === category.id
							? 'bg-blue-500 text-white'
							: 'bg-white text-zinc-600',
					)}
				>
					{category.name}
				</button>
			))}
		</div>
	);
};
```

- [ ] **Step 2: Create `ProductComplementsForm`**

`frontend/web/src/components/product-complements-form.tsx`:

```tsx
import { Minus, Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';
import type { Modifier, Option, Product } from '@/_types/product';

type SelectedOption = { id: string; name: string; price: number };

type ProductComplementsFormProps = {
	product: Product;
	onCancel: () => void;
	onConfirm: (selection: {
		amount: number;
		notes: string;
		options: SelectedOption[];
	}) => void;
};

const getSelectionHelpText = (modifier: Modifier) => {
	if (modifier.max_selections === 1) return 'Selecione uma opção';
	if (modifier.min_selections > 0)
		return `Selecione pelo menos ${modifier.min_selections} opções`;
	return `Selecione até ${modifier.max_selections} opções`;
};

export const ProductComplementsForm = ({
	product,
	onCancel,
	onConfirm,
}: ProductComplementsFormProps) => {
	const [selections, setSelections] = useState<Record<string, SelectedOption[]>>({});
	const [amount, setAmount] = useState(1);
	const [notes, setNotes] = useState('');

	const toggleOption = (modifier: Modifier, option: Option) => {
		setSelections((prev) => {
			const current = prev[modifier.id] ?? [];
			const alreadySelected = current.some((o) => o.id === option.id);

			if (alreadySelected) {
				return {
					...prev,
					[modifier.id]: current.filter((o) => o.id !== option.id),
				};
			}

			if (modifier.max_selections === 1) {
				return {
					...prev,
					[modifier.id]: [{ id: option.id, name: option.name, price: option.price }],
				};
			}

			if (current.length >= modifier.max_selections) {
				return prev;
			}

			return {
				...prev,
				[modifier.id]: [
					...current,
					{ id: option.id, name: option.name, price: option.price },
				],
			};
		});
	};

	const handleConfirm = () => {
		onConfirm({ amount, notes, options: Object.values(selections).flat() });
	};

	return (
		<div className="flex flex-col gap-4">
			<div>
				<h3 className="text-lg font-semibold">{product.name}</h3>
				<p className="text-sm text-zinc-500">{product.description}</p>
				<p className="text-sm font-medium text-zinc-700">
					{toDecimalCurrency(product.price)}
				</p>
			</div>

			<div className="flex flex-col gap-4 max-h-72 overflow-y-auto">
				{product.modifiers.map((modifier) => (
					<div key={modifier.id}>
						<div className="flex justify-between items-baseline">
							<span className="font-medium">{modifier.name}</span>
							<span className="text-xs text-zinc-400">
								{getSelectionHelpText(modifier)}
							</span>
						</div>
						<div className="mt-1 flex flex-col gap-1">
							{modifier.options.map((option) => {
								const isSelected = (selections[modifier.id] ?? []).some(
									(o) => o.id === option.id,
								);

								return (
									<label
										key={option.id}
										className={cn(
											'flex items-center justify-between gap-2 rounded-md px-2 py-1.5 cursor-pointer',
											isSelected ? 'bg-blue-50' : 'hover:bg-zinc-50',
										)}
									>
										<span className="flex items-center gap-2">
											<Checkbox
												checked={isSelected}
												onCheckedChange={() => toggleOption(modifier, option)}
											/>
											{option.name}
										</span>
										<span className="text-sm text-zinc-500">
											{toDecimalCurrency(option.price)}
										</span>
									</label>
								);
							})}
						</div>
					</div>
				))}
			</div>

			<div className="flex items-center justify-between">
				<span className="font-medium">Quantidade</span>
				<div className="flex items-center gap-3">
					<Button
						type="button"
						variant="outline"
						size="icon-sm"
						onClick={() => setAmount((a) => Math.max(1, a - 1))}
					>
						<Minus size={14} />
					</Button>
					<span className="w-6 text-center">{amount}</span>
					<Button
						type="button"
						variant="outline"
						size="icon-sm"
						onClick={() => setAmount((a) => a + 1)}
					>
						<Plus size={14} />
					</Button>
				</div>
			</div>

			<Textarea
				placeholder="Observações (opcional)"
				value={notes}
				onChange={(e) => setNotes(e.target.value)}
			/>

			<div className="flex gap-2 justify-end">
				<Button type="button" variant="outline" onClick={onCancel}>
					Voltar
				</Button>
				<Button type="button" onClick={handleConfirm}>
					Adicionar ao carrinho
				</Button>
			</div>
		</div>
	);
};
```

- [ ] **Step 3: Create `AddProductModal`**

`frontend/web/src/components/add-product-modal.tsx`:

```tsx
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { Minus, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { AddOrderProductInput } from '@/api/order-service';
import { OrderService } from '@/api/order-service';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ProductCategoryFilter } from '@/components/product-category-filter';
import { ProductComplementsForm } from '@/components/product-complements-form';
import { useAddProductsMutation } from '@/hooks/api/useAddProductsMutation';
import { useCategories } from '@/hooks/api/useCategories';
import { useProducts } from '@/hooks/api/useProducts';
import { useDebounce } from '@/hooks/useDebounce';
import { toDecimalCurrency } from '@/utils/currency';
import type { Order } from '@/_types/order';
import type { Product } from '@/_types/product';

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
	return `${productId}::${notes ?? ''}::${optionIds}`;
};

const cartItemTotal = (item: CartItem) =>
	(item.unitPrice + item.options.reduce((sum, o) => sum + o.price, 0)) * item.amount;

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

		const item: CartItem = {
			key: buildCartItemKey(selectedProduct.id, selection.notes, selection.options),
			productId: selectedProduct.id,
			name: selectedProduct.name,
			description: selectedProduct.description,
			unitPrice: selectedProduct.price,
			amount: selection.amount,
			notes: selection.notes || undefined,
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
			prev.map((item) => (item.key === key ? { ...item, amount: item.amount + 1 } : item)),
		);
	};

	const handleDecrementCartItem = (key: string) => {
		setCart((prev) =>
			prev
				.map((item) => (item.key === key ? { ...item, amount: item.amount - 1 } : item))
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
					const updatedOrder = await OrderService.getOrderByTableNumber(tableNumber);
					onOrderUpdated(updatedOrder.data[0]);
					queryClient.invalidateQueries({ queryKey: ['orders'] });
					toast.success('Itens adicionados ao pedido!');
					handleOpenChange(false);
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
			<DialogContent className="sm:max-w-3xl">
				{step === 'catalog' && (
					<>
						<DialogHeader>
							<DialogTitle>Adicionar item</DialogTitle>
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

						<div className="grid grid-cols-3 gap-3 max-h-64 overflow-y-auto">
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
							<div className="border-t pt-3">
								<p className="font-medium mb-2">Carrinho</p>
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
						</DialogHeader>
						<ProductComplementsForm
							product={selectedProduct}
							onCancel={() => {
								setSelectedProduct(null);
								setStep('catalog');
							}}
							onConfirm={handleConfirmComplements}
						/>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
};
```

- [ ] **Step 4: Wire the modal into `OrderView`**

In `frontend/web/src/components/order-view.tsx`, replace the full file contents:

```tsx
import { memo, useState } from 'react';
import { AddProductModal } from '@/components/add-product-modal';
import { toDecimalCurrency } from '@/utils/currency';
import type { Order } from '@/_types/order';

type OrderViewProps = {
	order: Order;
	onOrderUpdated: (order: Order) => void;
};

export const OrderView = memo(({ order, onOrderUpdated }: OrderViewProps) => {
	const [isAddProductModalOpen, setIsAddProductModalOpen] = useState(false);

	return (
		<div className="bg-white rounded-lg shadow-lg">
			<div className="p-4">
				<div className="bg-blue-100 px-6 py-4 rounded-lg shadow text-zinc-800">
					<div className="flex justify-between items-center">
						<span className="text-lg font-semibold">
							Mesa {order.table_number}
						</span>
						<span className="text-lg font-semibold">
							{toDecimalCurrency(order.total_price)}
						</span>
					</div>

					<div className="mt-2">
						<div className="flex justify-between items-center">
							<div className="flex gap-1">
								<span className="font-medium">Pedido:</span>
								<span className="text-zinc-600">
									{toDecimalCurrency(order.subtotal)}
								</span>
							</div>
							<div className="flex gap-1">
								<span className="font-medium">Desconto:</span>
								<span className="text-zinc-600">
									{toDecimalCurrency(order.discount)}
								</span>
							</div>
						</div>
						<div className="flex justify-between items-center">
							<div className="flex gap-1">
								<span className="font-medium">Tax. Serviço:</span>
								<span className="text-zinc-600">
									{toDecimalCurrency(order.service_tax)}
								</span>
							</div>
						</div>
					</div>
				</div>

				<div>
					<div className="flex px-2 mt-4 text-zinc-600 border-b border-zinc-100">
						<span className="w-4/6">Produto</span>
						<span className="w-1/6">Qtd.</span>
						<span className="w-1/6">Preço</span>
					</div>

					<div>
						{order.items?.map((item) => (
							<div key={item.id}>
								<div className="flex px-2 py-1 items-center justify-between text-zinc-600">
									<div className="w-4/6 flex gap-2 items-center">
										<span>{item.name}</span>
									</div>
									<span className="w-1/6">{item.amount}x</span>
									<span className="w-1/6">
										{(item.total_price / 100).toFixed(2).replace('.', ',')}
									</span>
								</div>
								{item?.options?.map((op) => {
									return (
										<div key={op.id} className="flex  text-sm text-zinc-400">
											<span className="px-4 w-4/6">- {op.name}</span>
											<span className="w-1/6">{item.amount}x</span>
											<span className="w-1/6">
												{(op.price / 100).toFixed(2).replace('.', ',')}
											</span>
										</div>
									);
								})}
							</div>
						))}
					</div>
				</div>

				<button
					type="button"
					onClick={() => setIsAddProductModalOpen(true)}
					className="bg-green-400 w-full text-white text-lg font-medium mt-6 px-4 py-2 rounded-lg shadow"
				>
					Adicionar item
				</button>
				<button
					type="button"
					className="bg-orange-400 w-full text-white text-lg font-medium mt-2 px-4 py-2 rounded-lg shadow"
				>
					Fechar pedido
				</button>
			</div>

			<AddProductModal
				open={isAddProductModalOpen}
				onOpenChange={setIsAddProductModalOpen}
				orderId={order.id}
				// table_number is optional on Order, but always set for Mesa orders (this view's only caller)
				tableNumber={order.table_number as number}
				onOrderUpdated={onOrderUpdated}
			/>
		</div>
	);
});
```

- [ ] **Step 5: Pass `onOrderUpdated` from the Table page**

In `frontend/web/src/pages/order/table/index.tsx`, change line 122 from:

```tsx
{selectedOrder && <OrderView order={selectedOrder} />}
```

to:

```tsx
{selectedOrder && (
	<OrderView order={selectedOrder} onOrderUpdated={setSelectedOrder} />
)}
```

- [ ] **Step 6: Verify — typecheck and lint**

Run:
```bash
cd frontend/web
npx tsc --noEmit
npx biome check .
```
Expected: both exit 0.

- [ ] **Step 7: Verify — manual round trip**

With a local backend running (`cd backend && docker-compose up -d && go run main.go`) and at least one category/product/modifier group seeded or created via the admin UI:

```bash
cd frontend
wails dev
```
(or `cd frontend/web && npm run dev` for the web UI alone, pointed at the running backend)

1. Open a Mesa with an open order, click "Adicionar item" — modal opens on the catalog step.
2. Type in the search box — product grid filters after a short debounce.
3. Click a category chip — grid filters to that category; click "Todas" — resets.
4. Click a product with modifier groups — complements step appears. Select a single-select (radio-like) group and a multi-select group up to its max; confirm the min/max help text updates as expected but never blocks the button.
5. Click "Adicionar ao carrinho" — returns to catalog step, cart section appears at the bottom with the item and running total.
6. Repeat with the same product + same options + same notes — cart quantity increments instead of adding a duplicate row.
7. Adjust quantity with +/- and remove an item from the cart — list updates correctly.
8. Click "Confirmar pedido" — modal closes, a success toast appears, and the Mesa order view immediately shows the new item(s) and updated total without needing to reselect the table.
9. Close the modal (X or outside click) mid-selection without confirming — reopening "Adicionar item" shows an empty cart (nothing persisted).
10. Force an error (e.g. stop the backend before confirming) — an error toast appears and the cart/modal stay open with the selection intact.

- [ ] **Step 8: Commit**

```bash
git add frontend/web/src/components/product-category-filter.tsx frontend/web/src/components/product-complements-form.tsx frontend/web/src/components/add-product-modal.tsx frontend/web/src/components/order-view.tsx frontend/web/src/pages/order/table/index.tsx
git commit -m "feat: add product selection modal to desktop Mesa order view"
```
