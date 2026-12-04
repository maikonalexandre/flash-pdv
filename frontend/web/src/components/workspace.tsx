import { Search } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';

/**
 * Two-column work area used by every service mode: the floor/catalog on the
 * left, the current order on the right as a fixed-width "receipt" column.
 */
export const Workspace = ({
	children,
	aside,
}: {
	children: ReactNode;
	aside: ReactNode;
}) => (
	<div className="flex h-full min-h-0 overflow-hidden">
		<section className="flex min-w-0 flex-1 flex-col px-5 pt-5 2xl:px-7 2xl:pt-6">
			{children}
		</section>
		<aside className="flex w-[400px] shrink-0 flex-col py-4 pr-4 xl:w-[460px] 2xl:w-[520px] 2xl:py-5 2xl:pr-5">
			{aside}
		</aside>
	</div>
);

export const SearchField = ({
	className,
	...props
}: ComponentProps<'input'>) => (
	<label
		className={cn(
			'flex h-11 shrink-0 items-center gap-2.5 rounded-lg border border-input bg-white px-3.5 transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/20',
			className,
		)}
	>
		<Search size={18} className="shrink-0 text-muted-foreground" />
		<input
			className="h-full w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground"
			{...props}
		/>
	</label>
);

export const Legend = ({ free, busy }: { free: number; busy: number }) => (
	<div className="flex items-center gap-4 text-[13px] text-muted-foreground">
		<span className="flex items-center gap-1.5">
			<span className="size-2.5 rounded-[3px] border border-[#c6ccc3] bg-white" />
			Livres <strong className="tabular font-semibold text-ink">{free}</strong>
		</span>
		<span className="flex items-center gap-1.5">
			<span className="size-2.5 rounded-[3px] bg-busy" />
			Ocupadas{' '}
			<strong className="tabular font-semibold text-ink">{busy}</strong>
		</span>
	</div>
);

/** One table or command on the floor board. Colour carries the state. */
export const SpotTile = ({
	number,
	busy,
	total,
	selected,
	onClick,
}: {
	number: number;
	busy: boolean;
	total?: number;
	selected: boolean;
	onClick: () => void;
}) => (
	<button
		type="button"
		onClick={onClick}
		aria-pressed={selected}
		className={cn(
			'relative flex h-[92px] flex-col 2xl:h-[108px] items-center justify-center gap-1 rounded-xl border outline-none transition-[background-color,border-color,box-shadow] focus-visible:ring-[3px] focus-visible:ring-ring/40',
			busy
				? 'border-busy/60 bg-busy-soft hover:border-busy'
				: 'border-line bg-white hover:border-[#bcc4b9]',
			selected &&
				'border-primary ring-2 ring-primary ring-offset-2 ring-offset-canvas hover:border-primary',
		)}
	>
		<span
			className={cn(
				'figure text-[28px] font-bold leading-none 2xl:text-[34px]',
				busy ? 'text-busy-ink' : 'text-ink',
			)}
		>
			{number}
		</span>
		<span
			className={cn(
				'tabular text-xs font-medium',
				busy ? 'text-busy-ink/80' : 'text-muted-foreground',
			)}
		>
			{busy ? (total ? toDecimalCurrency(total) : 'Ocupada') : 'Livre'}
		</span>
	</button>
);

export const EmptyState = ({
	icon: Icon,
	title,
	description,
	className,
}: {
	icon: typeof Search;
	title: string;
	description?: string;
	className?: string;
}) => (
	<div
		className={cn(
			'flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center',
			className,
		)}
	>
		<span className="mb-1 flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
			<Icon size={22} />
		</span>
		<p className="font-semibold text-ink">{title}</p>
		{description && (
			<p className="max-w-64 text-sm text-muted-foreground">{description}</p>
		)}
	</div>
);

/** White receipt-like panel on the right side of the workspace. */
export const Panel = ({ className, ...props }: ComponentProps<'div'>) => (
	<div
		className={cn(
			'flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgb(24_34_30/0.06),0_8px_24px_-12px_rgb(24_34_30/0.18)]',
			className,
		)}
		{...props}
	/>
);
