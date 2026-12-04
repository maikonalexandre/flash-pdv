import { SlidersHorizontal } from 'lucide-react';
import type { Product } from '@/_types/product';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';

/** True when the product can't be sold without picking at least one option. */
export const requiresOptions = (product: Product) =>
	product.modifiers?.some((m) => m.min_selections > 0) ?? false;

type ProductTileProps = {
	product: Product;
	quantity?: number;
	disabled?: boolean;
	/** Adds one unit with no options. */
	onAdd: (product: Product) => void;
	/** Opens the options / notes / quantity form. */
	onCustomize: (product: Product) => void;
};

export const ProductTile = ({
	product,
	quantity = 0,
	disabled,
	onAdd,
	onCustomize,
}: ProductTileProps) => {
	const hasOptions = (product.modifiers?.length ?? 0) > 0;
	const mustChoose = requiresOptions(product);

	return (
		<div className="relative">
			<button
				type="button"
				disabled={disabled}
				onClick={() => (mustChoose ? onCustomize(product) : onAdd(product))}
				onContextMenu={(e) => {
					e.preventDefault();
					if (!disabled) onCustomize(product);
				}}
				title={
					mustChoose
						? 'Toque para escolher as opções'
						: 'Toque para adicionar 1 unidade'
				}
				className={cn(
					'flex h-full min-h-[92px] w-full 2xl:min-h-[108px] flex-col justify-between gap-2 rounded-xl border bg-white p-3 text-left outline-none transition-[border-color,background-color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50',
					quantity > 0
						? 'border-primary/50 bg-[#f3f9f6] hover:border-primary'
						: 'border-line hover:border-[#bcc4b9]',
				)}
			>
				<span className="line-clamp-2 pr-7 font-medium leading-snug text-ink">
					{product.name}
				</span>
				<span className="tabular font-semibold text-ink">
					{toDecimalCurrency(product.price)}
				</span>
			</button>

			{quantity > 0 && (
				<span className="tabular pointer-events-none absolute top-2.5 right-2.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5 text-xs font-bold text-white">
					{quantity}
					<span className="sr-only"> no carrinho</span>
				</span>
			)}

			{hasOptions && !mustChoose && (
				<button
					type="button"
					disabled={disabled}
					onClick={() => onCustomize(product)}
					className="absolute right-2 bottom-2 flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-ink focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50"
				>
					<SlidersHorizontal size={12} />
					Opções
				</button>
			)}
		</div>
	);
};

export const ProductGrid = ({ children }: { children: React.ReactNode }) => (
	<div className="scroll-thin -mx-1 grid min-h-0 flex-1 grid-cols-[repeat(auto-fill,minmax(150px,1fr))] content-start gap-2.5 2xl:grid-cols-[repeat(auto-fill,minmax(184px,1fr))] 2xl:gap-3 overflow-y-auto px-1 pt-1 pb-5">
		{children}
	</div>
);
