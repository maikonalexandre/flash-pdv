import { useQueries, useQuery } from '@tanstack/react-query';
import { endOfDay, isSameDay, startOfDay } from 'date-fns';
import { useState } from 'react';
import { OrderService } from '@/api/order-service';
import { ProductService } from '@/api/product-service';
import { SettingsPage } from '@/components/settings-page';
import {
	type ChartMetric,
	OrdersChart,
} from '@/components/statistics/orders-chart';
import { PeriodFilter } from '@/components/statistics/period-filter';
import { CategoryRanking, TopProducts } from '@/components/statistics/rankings';
import { StatTile } from '@/components/statistics/stat-tiles';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { useCategories } from '@/hooks/api/useCategories';
import { toDecimalCurrency } from '@/utils/currency';
import {
	buildCategoryIndex,
	computeBuckets,
	computeCategoryShares,
	computeTopProducts,
	computeTotals,
	type OrderTypeFilter,
	type Period,
	type PeriodPreset,
	presetToPeriod,
	previousPeriod,
} from '@/utils/statistics';

const CLOSED_STATUSES = 'FINALIZADO,CANCELADO';

const TYPE_OPTIONS: { value: OrderTypeFilter; label: string }[] = [
	{ value: 'ALL', label: 'Todos os tipos' },
	{ value: 'MESA', label: 'Mesas' },
	{ value: 'COMANDA', label: 'Comandas' },
	{ value: 'DELIVERY', label: 'Entregas' },
	{ value: 'BALCAO', label: 'Balcão' },
];

const ALL_CATEGORIES = 'ALL';

export const Statistics = () => {
	const [preset, setPreset] = useState<PeriodPreset>('7d');
	const [period, setPeriod] = useState<Period>(() => presetToPeriod('7d'));
	const [type, setType] = useState<OrderTypeFilter>('ALL');
	const [categoryId, setCategoryId] = useState<string | undefined>();
	const [metric, setMetric] = useState<ChartMetric>('orders');

	const orders = useQuery({
		queryKey: ['orders', { status: CLOSED_STATUSES }],
		queryFn: () => OrderService.list({ status: CLOSED_STATUSES }),
		refetchInterval: 60_000,
	});
	const categories = useCategories(true);
	const categoryList = categories.data?.data ?? [];

	// Catalog per category, to tell which category each sold item belongs to.
	const productsByCategory = useQueries({
		queries: categoryList.map((category) => ({
			queryKey: ['products', { categoryId: category.id, name: '' }],
			queryFn: () => ProductService.list({ categoryId: category.id, name: '' }),
		})),
	});
	const index = buildCategoryIndex(
		categoryList.map((category, i) => ({
			categoryId: category.id,
			productNames: (productsByCategory[i]?.data?.data ?? []).map(
				(p) => p.name,
			),
		})),
	);

	const list = orders.data?.data ?? [];
	const filters = { period, type, categoryId, index };
	const totals = computeTotals(list, filters);
	const previous = computeTotals(list, {
		...filters,
		period: previousPeriod(period),
	});
	const buckets = computeBuckets(list, filters);
	const shares = computeCategoryShares(list, filters);
	const topProducts = computeTopProducts(list, filters);
	const hourly = isSameDay(period.from, period.to);

	return (
		<SettingsPage
			title="Estatísticas"
			description="Vendas com a conta fechada. Os números se atualizam a cada minuto."
			toolbar={
				<div className="flex flex-wrap items-center gap-2">
					<PeriodFilter
						preset={preset}
						period={period}
						onPreset={(next) => {
							setPreset(next);
							setPeriod(presetToPeriod(next));
						}}
						onCustom={(range) => {
							setPreset('custom');
							setPeriod({
								from: startOfDay(range.from),
								to: endOfDay(range.to),
							});
						}}
					/>
					<Select
						value={type}
						onValueChange={(value) => setType(value as OrderTypeFilter)}
					>
						<SelectTrigger aria-label="Tipo de pedido" className="w-44">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							{TYPE_OPTIONS.map((o) => (
								<SelectItem key={o.value} value={o.value}>
									{o.label}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
					<Select
						value={categoryId ?? ALL_CATEGORIES}
						onValueChange={(value) =>
							setCategoryId(value === ALL_CATEGORIES ? undefined : value)
						}
					>
						<SelectTrigger aria-label="Categoria" className="w-48">
							<SelectValue />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value={ALL_CATEGORIES}>
								Todas as categorias
							</SelectItem>
							{categoryList.map((c) => (
								<SelectItem key={c.id} value={c.id}>
									{c.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			}
		>
			<div className="flex flex-col gap-5 2xl:gap-6">
				<div className="grid grid-cols-5 gap-3 2xl:gap-4">
					<StatTile
						hero
						className="col-span-2"
						label={categoryId ? 'Faturamento da categoria' : 'Faturamento'}
						value={toDecimalCurrency(totals.revenue)}
						delta={{ current: totals.revenue, previous: previous.revenue }}
					/>
					<StatTile
						label="Pedidos fechados"
						value={totals.completed.toLocaleString('pt-BR')}
						delta={{ current: totals.completed, previous: previous.completed }}
					/>
					<StatTile
						label="Ticket médio"
						value={toDecimalCurrency(totals.averageTicket)}
						delta={{
							current: totals.averageTicket,
							previous: previous.averageTicket,
						}}
					/>
					<StatTile
						label="Cancelados"
						value={totals.cancelled.toLocaleString('pt-BR')}
						delta={{
							current: totals.cancelled,
							previous: previous.cancelled,
							upIsGood: false,
						}}
					/>
				</div>

				<div className="grid grid-cols-[1fr_340px] items-start gap-5 2xl:grid-cols-[1fr_420px] 2xl:gap-6">
					<OrdersChart
						buckets={buckets}
						hourly={hourly}
						metric={metric}
						onMetricChange={setMetric}
						refreshing={orders.isFetching && !orders.isLoading}
					/>
					<div className="flex flex-col gap-5 2xl:gap-6">
						<CategoryRanking
							shares={shares}
							categories={categoryList}
							selectedId={categoryId}
							onSelect={setCategoryId}
						/>
						<TopProducts products={topProducts} />
					</div>
				</div>
			</div>
		</SettingsPage>
	);
};
