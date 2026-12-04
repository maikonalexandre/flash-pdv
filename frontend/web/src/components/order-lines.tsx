import { Minus, Plus, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';

type LineDetailsProps = {
	options?: { id: string; name: string }[];
	notes?: string;
};

const LineDetails = ({ options, notes }: LineDetailsProps) => {
	if (!options?.length && !notes) return null;
	return (
		<div className="mt-0.5 flex flex-col gap-0.5 text-[13px] leading-snug text-muted-foreground">
			{options?.map((op) => (
				<span key={op.id}>+ {op.name}</span>
			))}
			{notes && <span className="italic">“{notes}”</span>}
		</div>
	);
};

/** Read-only line of an order already on the server, receipt style. */
export const OrderLine = ({
	amount,
	name,
	total,
	options,
	notes,
	onRemove,
	removeDisabled,
}: LineDetailsProps & {
	amount: number;
	name: string;
	total: number;
	onRemove?: () => void;
	removeDisabled?: boolean;
}) => (
	<li className="flex items-start gap-3 py-3">
		<span className="tabular mt-px w-7 shrink-0 text-right font-semibold text-muted-foreground">
			{amount}×
		</span>
		<div className="min-w-0 flex-1">
			<p className="font-medium leading-snug text-ink">{name}</p>
			<LineDetails options={options} notes={notes} />
		</div>
		<span className="tabular mt-px shrink-0 font-semibold text-ink">
			{toDecimalCurrency(total)}
		</span>
		{onRemove && (
			<Button
				type="button"
				variant="ghost"
				size="icon-xs"
				aria-label={`Remover ${name}`}
				className="-my-0.5 -mr-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
				disabled={removeDisabled}
				onClick={onRemove}
			>
				<X size={14} />
			</Button>
		)}
	</li>
);

/** Editable line of a local cart, with a touch-friendly quantity stepper. */
export const CartLine = ({
	amount,
	name,
	total,
	options,
	notes,
	disabled,
	onIncrement,
	onDecrement,
	onRemove,
}: LineDetailsProps & {
	amount: number;
	name: string;
	total: number;
	disabled?: boolean;
	onIncrement: () => void;
	onDecrement: () => void;
	onRemove: () => void;
}) => (
	<li className="flex items-start gap-3 py-3">
		<div className="min-w-0 flex-1">
			<p className="font-medium leading-snug text-ink">{name}</p>
			<LineDetails options={options} notes={notes} />
			<div className="mt-2 flex items-center gap-1">
				<Stepper
					value={amount}
					disabled={disabled}
					onIncrement={onIncrement}
					onDecrement={onDecrement}
					label={name}
				/>
				<Button
					type="button"
					variant="ghost"
					size="sm"
					disabled={disabled}
					className="ml-1 h-8 px-2 text-[13px] font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
					onClick={onRemove}
				>
					Remover
				</Button>
			</div>
		</div>
		<span className="tabular mt-px shrink-0 font-semibold text-ink">
			{toDecimalCurrency(total)}
		</span>
	</li>
);

export const Stepper = ({
	value,
	disabled,
	onIncrement,
	onDecrement,
	label,
	size = 'sm',
}: {
	value: number;
	disabled?: boolean;
	onIncrement: () => void;
	onDecrement: () => void;
	label?: string;
	size?: 'sm' | 'md';
}) => (
	<div
		className={cn(
			'flex items-center rounded-lg border border-input bg-white',
			size === 'md' ? 'h-10' : 'h-8',
		)}
	>
		<button
			type="button"
			aria-label={label ? `Diminuir ${label}` : 'Diminuir'}
			disabled={disabled}
			onClick={onDecrement}
			className={cn(
				'flex h-full items-center justify-center rounded-l-lg text-ink outline-none hover:bg-accent focus-visible:bg-accent disabled:opacity-40',
				size === 'md' ? 'w-10' : 'w-8',
			)}
		>
			<Minus size={14} />
		</button>
		<span
			className={cn(
				'tabular text-center font-semibold',
				size === 'md' ? 'w-9 text-base' : 'w-7 text-sm',
			)}
		>
			{value}
		</span>
		<button
			type="button"
			aria-label={label ? `Aumentar ${label}` : 'Aumentar'}
			disabled={disabled}
			onClick={onIncrement}
			className={cn(
				'flex h-full items-center justify-center rounded-r-lg text-ink outline-none hover:bg-accent focus-visible:bg-accent disabled:opacity-40',
				size === 'md' ? 'w-10' : 'w-8',
			)}
		>
			<Plus size={14} />
		</button>
	</div>
);

/** A label/value row for subtotal, fees and the final total. */
export const SummaryRow = ({
	label,
	value,
	className,
}: {
	label: ReactNode;
	value: ReactNode;
	className?: string;
}) => (
	<div
		className={cn(
			'flex items-baseline justify-between text-sm text-muted-foreground',
			className,
		)}
	>
		<span>{label}</span>
		<span className="tabular">{value}</span>
	</div>
);
