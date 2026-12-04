import { Package, Tags } from 'lucide-react';
import type { Category } from '@/_types/category';
import { Section } from '@/components/settings-page';
import { EmptyState } from '@/components/workspace';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';
import {
	type CategoryShare,
	type ProductSale,
	UNCATEGORIZED,
} from '@/utils/statistics';

export const CategoryRanking = ({
	shares,
	categories,
	selectedId,
	onSelect,
}: {
	shares: CategoryShare[];
	categories: Category[];
	selectedId?: string;
	onSelect: (id: string | undefined) => void;
}) => {
	const names = new Map(categories.map((c) => [c.id, c.name]));
	const top = shares[0]?.revenue || 1;

	return (
		<Section
			title="Vendas por categoria"
			description="Toque em uma categoria para filtrar o painel."
		>
			{shares.length ? (
				<ul className="flex flex-col gap-1 p-3">
					{shares.map((share) => {
						const isUncategorized = share.id === UNCATEGORIZED;
						const selected = selectedId === share.id;
						const dimmed = !!selectedId && !selected;
						return (
							<li key={share.id}>
								<button
									type="button"
									disabled={isUncategorized}
									aria-pressed={selected}
									onClick={() => onSelect(selected ? undefined : share.id)}
									className={cn(
										'flex w-full flex-col gap-1.5 rounded-lg px-2 py-2 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 enabled:hover:bg-muted',
										selected && 'bg-primary/10 enabled:hover:bg-primary/10',
									)}
								>
									<span className="flex items-baseline justify-between gap-3 text-sm">
										<span
											className={cn(
												'truncate font-medium',
												isUncategorized && 'text-muted-foreground',
											)}
										>
											{isUncategorized
												? 'Sem categoria'
												: (names.get(share.id) ?? 'Categoria excluída')}
										</span>
										<span className="tabular shrink-0 font-semibold">
											{toDecimalCurrency(share.revenue)}
										</span>
									</span>
									<span className="flex items-center gap-3">
										<span className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
											<span
												className={cn(
													'block h-full rounded-full',
													dimmed || isUncategorized
														? 'bg-[#b9c1b6]'
														: 'bg-primary',
												)}
												style={{ width: `${(share.revenue / top) * 100}%` }}
											/>
										</span>
										<span className="tabular w-14 shrink-0 text-right text-xs text-muted-foreground">
											{share.quantity} un.
										</span>
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			) : (
				<EmptyState
					icon={Tags}
					title="Sem vendas no período"
					className="py-10"
				/>
			)}
		</Section>
	);
};

export const TopProducts = ({ products }: { products: ProductSale[] }) => (
	<Section title="Mais vendidos" description="Por quantidade de unidades.">
		{products.length ? (
			<ol className="divide-y divide-line">
				{products.map((p, i) => (
					<li key={p.name} className="flex items-center gap-3 px-5 py-2.5">
						<span className="tabular w-4 shrink-0 text-sm font-semibold text-muted-foreground">
							{i + 1}
						</span>
						<span className="min-w-0 flex-1 truncate text-sm font-medium">
							{p.name}
						</span>
						<span className="tabular shrink-0 text-sm text-muted-foreground">
							{p.quantity} un.
						</span>
						<span className="tabular w-24 shrink-0 text-right text-sm font-semibold">
							{toDecimalCurrency(p.revenue)}
						</span>
					</li>
				))}
			</ol>
		) : (
			<EmptyState
				icon={Package}
				title="Sem vendas no período"
				className="py-10"
			/>
		)}
	</Section>
);
