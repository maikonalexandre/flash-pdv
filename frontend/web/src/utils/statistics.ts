import {
	differenceInCalendarDays,
	eachDayOfInterval,
	endOfDay,
	format,
	isSameDay,
	startOfDay,
	startOfMonth,
	subDays,
} from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Order } from '@/_types/order';

export type PeriodPreset = 'today' | '7d' | '30d' | 'month' | 'custom';

export type Period = { from: Date; to: Date };

export type OrderTypeFilter =
	| 'ALL'
	| 'MESA'
	| 'COMANDA'
	| 'DELIVERY'
	| 'BALCAO';

export const presetToPeriod = (preset: Exclude<PeriodPreset, 'custom'>) => {
	const now = new Date();
	const to = endOfDay(now);
	switch (preset) {
		case 'today':
			return { from: startOfDay(now), to };
		case '7d':
			return { from: startOfDay(subDays(now, 6)), to };
		case '30d':
			return { from: startOfDay(subDays(now, 29)), to };
		case 'month':
			return { from: startOfMonth(now), to };
	}
};

/** The period of the same length right before `period`, for deltas. */
export const previousPeriod = ({ from, to }: Period): Period => {
	const days = differenceInCalendarDays(to, from) + 1;
	return {
		from: startOfDay(subDays(from, days)),
		to: endOfDay(subDays(from, 1)),
	};
};

/**
 * Order items don't carry the product id (only a copy of its name), so the
 * category of an item is found by matching its name against the catalog.
 */
export type CategoryIndex = Map<string, string[]>;

export const buildCategoryIndex = (
	productsByCategory: { categoryId: string; productNames: string[] }[],
): CategoryIndex => {
	const index: CategoryIndex = new Map();
	for (const { categoryId, productNames } of productsByCategory) {
		for (const name of productNames) {
			const key = name.trim().toLowerCase();
			index.set(key, [...(index.get(key) ?? []), categoryId]);
		}
	}
	return index;
};

const categoriesOf = (index: CategoryIndex, itemName: string) =>
	index.get(itemName.trim().toLowerCase()) ?? [];

export const UNCATEGORIZED = '__none__';

type Filters = {
	period: Period;
	type: OrderTypeFilter;
	categoryId?: string;
	index: CategoryIndex;
};

const inPeriod = (order: Order, { from, to }: Period) => {
	const created = new Date(order.created_at);
	return created >= from && created <= to;
};

/** Value of an order under the current filters: whole order, or only the
 * items that belong to the selected category. */
const orderValue = (
	order: Order,
	categoryId: string | undefined,
	index: CategoryIndex,
) => {
	if (!categoryId) return order.total_price;
	return (order.items ?? [])
		.filter((item) => categoriesOf(index, item.name).includes(categoryId))
		.reduce((sum, item) => sum + item.total_price, 0);
};

const matches = (order: Order, filters: Filters) => {
	if (!inPeriod(order, filters.period)) return false;
	if (filters.type !== 'ALL' && order.type !== filters.type) return false;
	if (!filters.categoryId) return true;
	const categoryId = filters.categoryId;
	return (order.items ?? []).some((item) =>
		categoriesOf(filters.index, item.name).includes(categoryId),
	);
};

export type Totals = {
	revenue: number;
	completed: number;
	cancelled: number;
	averageTicket: number;
};

export const computeTotals = (orders: Order[], filters: Filters): Totals => {
	let revenue = 0;
	let completed = 0;
	let cancelled = 0;
	for (const order of orders) {
		if (!matches(order, filters)) continue;
		if (order.status === 'CANCELADO') {
			cancelled += 1;
		} else if (order.status === 'FINALIZADO') {
			completed += 1;
			revenue += orderValue(order, filters.categoryId, filters.index);
		}
	}
	return {
		revenue,
		completed,
		cancelled,
		averageTicket: completed ? Math.round(revenue / completed) : 0,
	};
};

export type Bucket = {
	key: string;
	/** Short label for the axis. */
	label: string;
	/** Full label for tooltip and table. */
	longLabel: string;
	orders: number;
	revenue: number;
};

/** One bucket per hour when the period is a single day, otherwise per day. */
export const computeBuckets = (orders: Order[], filters: Filters): Bucket[] => {
	const { from, to } = filters.period;
	const hourly = isSameDay(from, to);

	const buckets: Bucket[] = hourly
		? Array.from({ length: 24 }, (_, hour) => ({
				key: String(hour),
				label: `${hour}h`,
				longLabel: `${String(hour).padStart(2, '0')}:00 às ${String(hour).padStart(2, '0')}:59`,
				orders: 0,
				revenue: 0,
			}))
		: eachDayOfInterval({ start: from, end: to }).map((day) => ({
				key: format(day, 'yyyy-MM-dd'),
				label: format(day, 'dd/MM'),
				longLabel: format(day, "EEEE, d 'de' MMMM", { locale: ptBR }),
				orders: 0,
				revenue: 0,
			}));

	const byKey = new Map(buckets.map((b) => [b.key, b]));
	for (const order of orders) {
		if (order.status !== 'FINALIZADO' || !matches(order, filters)) continue;
		const created = new Date(order.created_at);
		const key = hourly
			? String(created.getHours())
			: format(created, 'yyyy-MM-dd');
		const bucket = byKey.get(key);
		if (!bucket) continue;
		bucket.orders += 1;
		bucket.revenue += orderValue(order, filters.categoryId, filters.index);
	}
	return buckets;
};

export type CategoryShare = {
	id: string;
	revenue: number;
	quantity: number;
};

/** Sales split by category for completed orders. Ignores the category filter
 * on purpose: the ranking is what the reader uses to pick one. */
export const computeCategoryShares = (
	orders: Order[],
	filters: Filters,
): CategoryShare[] => {
	const shares = new Map<string, CategoryShare>();
	const unfiltered = { ...filters, categoryId: undefined };
	for (const order of orders) {
		if (order.status !== 'FINALIZADO' || !matches(order, unfiltered)) continue;
		for (const item of order.items ?? []) {
			const ids = categoriesOf(filters.index, item.name);
			for (const id of ids.length ? ids : [UNCATEGORIZED]) {
				const share = shares.get(id) ?? { id, revenue: 0, quantity: 0 };
				share.revenue += item.total_price;
				share.quantity += item.amount;
				shares.set(id, share);
			}
		}
	}
	return [...shares.values()].sort((a, b) => b.revenue - a.revenue);
};

export type ProductSale = { name: string; quantity: number; revenue: number };

export const computeTopProducts = (
	orders: Order[],
	filters: Filters,
	limit = 6,
): ProductSale[] => {
	const sales = new Map<string, ProductSale>();
	for (const order of orders) {
		if (order.status !== 'FINALIZADO' || !matches(order, filters)) continue;
		for (const item of order.items ?? []) {
			if (
				filters.categoryId &&
				!categoriesOf(filters.index, item.name).includes(filters.categoryId)
			)
				continue;
			const key = item.name.trim().toLowerCase();
			const sale = sales.get(key) ?? {
				name: item.name,
				quantity: 0,
				revenue: 0,
			};
			sale.quantity += item.amount;
			sale.revenue += item.total_price;
			sales.set(key, sale);
		}
	}
	return [...sales.values()]
		.sort((a, b) => b.quantity - a.quantity || b.revenue - a.revenue)
		.slice(0, limit);
};

/** Clean axis ticks from 0 to a rounded ceiling. */
export const niceTicks = (max: number, count = 4): number[] => {
	if (max <= 0) return [0, 1];
	const raw = max / count;
	const magnitude = 10 ** Math.floor(Math.log10(raw));
	const step =
		[1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw) ??
		10 * magnitude;
	const top = Math.ceil(max / step) * step;
	return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
};
