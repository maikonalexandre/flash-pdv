# Add Product Modal (Desktop Frontend) — Design

Date: 2026-09-16
Scope: `frontend/web` only. Mesa flow only (Comanda screen is out of scope).

## Problem

The desktop frontend's Mesa order view has an "Adicionar item" button
([order-view.tsx:81-86](../../../frontend/web/src/components/order-view.tsx))
with no handler. Unlike mobile, desktop has no infrastructure at all for
browsing products, filtering by category, or selecting modifiers/complements —
no `api/`, `hooks/api/`, or `_types/` for products/categories beyond a bare
`Product` type. This is a from-scratch build mirroring the mobile app's
proven domain logic (`mobile/src/screens/order/*`, `mobile/src/store/order-store.ts`),
adapted to a desktop modal instead of mobile's tabbed screens.

The backend already fully supports this: `POST /order/{orderId}/add/products`
accepts `{ products: OrderProductInput[] }` where each item can carry
`options` (selected modifier choices) — see `backend/src/dto/order_dto.go`.
No backend changes are needed.

## Decisions made with the user

- **Cart shape**: multi-product cart, like mobile — user adds several
  products (each with its own complements/quantity/notes) before submitting
  everything in one API call, not one-product-per-call.
- **Modal layout**: two steps inside a single `Dialog` — a catalog step
  (category filter + search + product grid + cart list) and a complements
  step (shown after picking a product), not a side-by-side panel or two
  separate dialogs.
- **Scope**: Mesa only. The Comanda screen (`pages/order/command/index.tsx`)
  stays a stub; this work doesn't touch it.
- **Search**: include a text search (`GET /product/list?name=`) alongside
  category filtering, combined via the existing `useDebounce` hook.
- **Complement validation**: match mobile exactly — `min_selections` is
  informational text only, never blocks confirmation. No behavior
  divergence between clients without separate authorization.
- **Cart persistence**: cart lives in the modal's local component state
  only. Closing the modal without confirming discards it. No new Zustand
  store.
- **Cart editing**: items already in the cart can have their quantity
  adjusted or be removed before final confirmation.

## Architecture

One `AddProductModal` component (Radix `Dialog`, following the pattern in
`components/ui/dialog.tsx`), with two internal steps toggled by local state:

1. **Catalog step** — category filter chips + text search + product grid
   (from `useProducts`) + a cart summary list at the bottom (quantity
   +/-, remove, running total) + "Confirmar pedido (N itens)" button.
2. **Complements step** — entered by clicking a product card. Shows the
   product's modifier groups (single-select if `max_selections === 1`,
   else multi-select up to `max_selections`, with informational
   min/max text), a quantity stepper (default 1, min 1), a notes
   textarea, and "Adicionar ao carrinho" (merges into cart, returns to
   catalog step) / "Voltar" (discards, returns to catalog step without
   adding).

Cart dedupe: adding a product with the same product id + notes + sorted
option ids as an existing cart entry increments that entry's `amount`
instead of creating a duplicate line — mirrors mobile's
`buildProductKey` behavior in `order-store.ts`.

On "Confirmar pedido": call the add-products mutation with the full
cart mapped to the backend's `OrderProductInput` shape. On success:
refetch the order via `OrderService.getOrderByTableNumber`, invalidate
the `['orders']` query, call the `onOrderUpdated` callback so the
parent page's `selectedOrder` state updates, clear the cart, close the
modal. On failure: `toast.error`, keep the modal open with the cart
intact so the user doesn't lose their selections.

## New files

- `frontend/web/src/_types/category.ts` — `Category { id, name, description }`,
  mirroring backend `CategoryOutput`.
- `frontend/web/src/api/category-service.ts` — `CategoryService.list()` →
  `GET /categories`.
- `frontend/web/src/api/product-service.ts` — `ProductService.list({ categoryId?, name? })`
  → `GET /product/list?category_id=&name=`.
- `frontend/web/src/hooks/api/useCategories.ts` — `useQuery(['categories'], ...)`,
  `enabled` only while the modal is open.
- `frontend/web/src/hooks/api/useProducts.ts` — `useQuery(['products', { categoryId, name }], ...)`,
  same `enabled` gating.
- `frontend/web/src/hooks/api/useAddProductsMutation.ts` — `useMutation` wrapping
  the new `OrderService.addProducts`.
- `frontend/web/src/components/add-product-modal.tsx` — top-level modal,
  owns step state and cart state.
- `frontend/web/src/components/product-category-filter.tsx` — category chip
  row (+ "Todas"), used inside the catalog step.
- `frontend/web/src/components/product-complements-form.tsx` — the
  complements step's form (modifier groups, quantity, notes).

## Edited files

- `frontend/web/src/api/order-service.ts` — add `addProducts(orderId, products)`
  → `POST /order/{orderId}/add/products`, and export it from `OrderService`.
- `frontend/web/src/components/order-view.tsx` — wire the "Adicionar item"
  button's `onClick` to open `AddProductModal`; add an `onOrderUpdated`
  prop and forward it.
- `frontend/web/src/pages/order/table/index.tsx` — pass `onOrderUpdated={setSelectedOrder}`
  (or equivalent) to `OrderView` so the displayed order refreshes after
  items are added, since `selectedOrder` is local state, not derived
  reactively from the `orders` query.

## Data flow / payload shape

Cart item (local, not a shared type — defined in `add-product-modal.tsx`):

```ts
type CartItem = {
	key: string; // dedupe key: productId + notes + sorted option ids
	productId: string;
	name: string;
	description: string;
	unitPrice: number;
	amount: number;
	notes?: string;
	options: { id: string; name: string; price: number }[];
};
```

Submission payload (mirrors `backend/src/dto/order_dto.go`'s `AddOrderProduct`):

```ts
{
	products: cart.map((item) => ({
		id: item.productId,
		name: item.name,
		price: item.unitPrice,
		amount: item.amount,
		description: item.description,
		notes: item.notes ?? '',
		options: item.options,
	}));
}
```

## Error handling

Mutation failure shows `toast.error` (existing `sonner` pattern, see
`pages/order/table/index.tsx`) and leaves the modal + cart untouched so
the user can retry without re-entering their selections. No new error
states beyond the existing toast convention.

## Testing

The desktop frontend has no test framework configured (no `vitest`/`jest`
in `package.json`). Verification is manual: `wails dev` (or
`frontend/web`'s `npm run dev`), exercising category filter, search,
single- and multi-select modifiers, quantity/remove in cart, and the
full add-to-order round trip against a local backend + Postgres. Also
run `npx biome check .` and `npm run build` (tsc) before considering
the work done.

## Out of scope

- Comanda screen implementation.
- Any backend changes (DTOs already support this).
- Hard validation of `min_selections` (kept lenient, matching mobile).
- A global cart store shared across modal open/close cycles.
