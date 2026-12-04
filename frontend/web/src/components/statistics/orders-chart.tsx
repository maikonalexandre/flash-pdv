import { BarChart3 } from 'lucide-react';
import { useState } from 'react';
import { Section } from '@/components/settings-page';
import { EmptyState } from '@/components/workspace';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';
import { type Bucket, niceTicks } from '@/utils/statistics';

export type ChartMetric = 'orders' | 'revenue';

const compactBRL = (cents: number) =>
	new Intl.NumberFormat('pt-BR', {
		style: 'currency',
		currency: 'BRL',
		notation: 'compact',
		maximumFractionDigits: 1,
	}).format(cents / 100);

const formatValue = (metric: ChartMetric, value: number) =>
	metric === 'orders'
		? `${value} ${value === 1 ? 'pedido' : 'pedidos'}`
		: toDecimalCurrency(value);

const Toggle = <T extends string>({
	value,
	options,
	onChange,
	label,
}: {
	value: T;
	options: { value: T; label: string }[];
	onChange: (value: T) => void;
	label: string;
}) => (
	<fieldset className="flex rounded-lg bg-secondary p-0.5">
		<legend className="sr-only">{label}</legend>
		{options.map((o) => (
			<button
				key={o.value}
				type="button"
				aria-pressed={value === o.value}
				onClick={() => onChange(o.value)}
				className={cn(
					'h-7 rounded-md px-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40',
					value === o.value
						? 'bg-white text-ink shadow-[0_1px_2px_rgb(24_34_30/0.12)]'
						: 'text-muted-foreground hover:text-ink',
				)}
			>
				{o.label}
			</button>
		))}
	</fieldset>
);

export const OrdersChart = ({
	buckets,
	hourly,
	metric,
	onMetricChange,
	refreshing,
}: {
	buckets: Bucket[];
	hourly: boolean;
	metric: ChartMetric;
	onMetricChange: (metric: ChartMetric) => void;
	refreshing?: boolean;
}) => {
	const [view, setView] = useState<'chart' | 'table'>('chart');
	const [active, setActive] = useState<string | null>(null);

	const values = buckets.map((b) => b[metric]);
	const max = Math.max(0, ...values);
	const ticks = niceTicks(max).filter(
		// Orders are whole numbers; drop fractional ticks.
		(t) => metric === 'revenue' || Number.isInteger(t),
	);
	const top = ticks.at(-1) || 1;
	const peakIndex = max > 0 ? values.indexOf(max) : -1;
	const hasData = max > 0;

	// Keep x labels from colliding: show roughly 12 at most.
	const labelEvery = Math.max(1, Math.ceil(buckets.length / 12));

	const title = `${metric === 'orders' ? 'Pedidos' : 'Faturamento'} por ${hourly ? 'hora' : 'dia'}`;

	return (
		<Section
			title={title}
			description="Pedidos com a conta fechada no período."
			actions={
				<div className="flex items-center gap-2">
					<Toggle
						label="Medida"
						value={metric}
						onChange={onMetricChange}
						options={[
							{ value: 'orders', label: 'Pedidos' },
							{ value: 'revenue', label: 'Faturamento' },
						]}
					/>
					<Toggle
						label="Visualização"
						value={view}
						onChange={setView}
						options={[
							{ value: 'chart', label: 'Gráfico' },
							{ value: 'table', label: 'Tabela' },
						]}
					/>
				</div>
			}
		>
			<div
				className={cn(
					'px-5 pt-5 pb-4 transition-opacity',
					refreshing && 'opacity-60',
				)}
			>
				{view === 'table' ? (
					<div className="scroll-thin max-h-[clamp(300px,46vh,560px)] overflow-y-auto">
						<table className="w-full text-sm">
							<thead className="sticky top-0 bg-white">
								<tr className="border-b border-line text-left text-[13px] text-muted-foreground">
									<th className="py-2 font-medium">
										{hourly ? 'Horário' : 'Dia'}
									</th>
									<th className="py-2 text-right font-medium">Pedidos</th>
									<th className="py-2 text-right font-medium">Faturamento</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-line">
								{buckets.map((b) => (
									<tr key={b.key}>
										<td className="py-2 first-letter:uppercase">
											{b.longLabel}
										</td>
										<td className="tabular py-2 text-right">{b.orders}</td>
										<td className="tabular py-2 text-right">
											{toDecimalCurrency(b.revenue)}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				) : (
					<div className="relative">
						<div className="relative h-[clamp(240px,38vh,480px)] pl-16">
							{/* Gridlines and y ticks */}
							{ticks.map((t) => (
								<div
									key={t}
									className="pointer-events-none absolute right-0 left-16 border-t border-line"
									style={{ bottom: `${(t / top) * 100}%` }}
								>
									<span className="tabular absolute -top-2 -left-16 w-14 text-right text-xs leading-none text-muted-foreground">
										{metric === 'orders' ? t : compactBRL(t)}
									</span>
								</div>
							))}

							{/* Bars: the whole column is the hit target */}
							<div className="absolute inset-0 left-16 flex items-end">
								{buckets.map((b, i) => {
									const value = b[metric];
									const height = (value / top) * 100;
									const isActive = active === b.key;
									return (
										<button
											key={b.key}
											type="button"
											aria-label={`${b.longLabel}: ${formatValue(metric, value)}`}
											onPointerEnter={() => setActive(b.key)}
											onPointerLeave={() => setActive(null)}
											onFocus={() => setActive(b.key)}
											onBlur={() => setActive(null)}
											className={cn(
												'relative flex h-full flex-1 cursor-default items-end justify-center px-px outline-none',
												isActive && 'bg-muted',
											)}
										>
											{value > 0 && (
												<span
													className={cn(
														'block w-full max-w-6 rounded-t-[4px] transition-colors',
														isActive ? 'bg-[#0c5c46]' : 'bg-primary',
													)}
													style={{ height: `${height}%` }}
												/>
											)}

											{/* Direct label on the peak only */}
											{i === peakIndex && !isActive && (
												<span
													className="tabular pointer-events-none absolute left-1/2 -translate-x-1/2 text-xs font-semibold whitespace-nowrap text-ink"
													style={{ bottom: `calc(${height}% + 4px)` }}
												>
													{metric === 'orders' ? value : compactBRL(value)}
												</span>
											)}

											{isActive && (
												<span
													className="pointer-events-none absolute left-1/2 z-10 block -translate-x-1/2 rounded-lg bg-white px-3 py-2 whitespace-nowrap shadow-[0_8px_24px_-8px_rgb(24_34_30/0.35)] ring-1 ring-line"
													style={{
														bottom: `calc(${Math.min(height, 82)}% + 8px)`,
													}}
												>
													<span className="tabular block text-sm font-semibold text-ink">
														{formatValue(metric, value)}
													</span>
													<span className="block text-xs text-muted-foreground first-letter:uppercase">
														{b.longLabel}
													</span>
												</span>
											)}
										</button>
									);
								})}
							</div>
						</div>

						{/* X labels */}
						<div className="mt-2 flex pl-16" aria-hidden="true">
							{buckets.map((b, i) => (
								<span
									key={b.key}
									className="tabular flex-1 text-center text-[11px] text-muted-foreground"
								>
									{i % labelEvery === 0 ? b.label : ''}
								</span>
							))}
						</div>

						{!hasData && (
							<div className="absolute inset-0 flex items-center justify-center bg-white/70">
								<EmptyState
									icon={BarChart3}
									title="Nenhuma venda nesse período"
									description="Escolha outro período ou tire os filtros."
								/>
							</div>
						)}
					</div>
				)}
			</div>
		</Section>
	);
};
