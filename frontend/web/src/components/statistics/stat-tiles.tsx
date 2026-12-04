import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

type Delta = {
	current: number;
	previous: number;
	/** Whether a rise is good news (revenue) or bad news (cancellations). */
	upIsGood?: boolean;
};

const DeltaLine = ({ current, previous, upIsGood = true }: Delta) => {
	if (previous === 0) {
		return (
			<p className="text-[13px] text-muted-foreground">
				Sem dados no período anterior
			</p>
		);
	}
	const change = (current - previous) / previous;
	if (Math.abs(change) < 0.005) {
		return (
			<p className="text-[13px] text-muted-foreground">
				Igual ao período anterior
			</p>
		);
	}
	const up = change > 0;
	const good = up === upIsGood;
	const Icon = up ? ArrowUpRight : ArrowDownRight;
	return (
		<p className="flex items-center gap-1 text-[13px] text-muted-foreground">
			<span
				className={cn(
					'flex items-center gap-0.5 font-semibold',
					good ? 'text-success' : 'text-destructive',
				)}
			>
				<Icon size={14} strokeWidth={2.5} />
				{Math.abs(change * 100).toLocaleString('pt-BR', {
					maximumFractionDigits: 0,
				})}
				%
			</span>
			vs. período anterior
		</p>
	);
};

export const StatTile = ({
	label,
	value,
	delta,
	hero,
	className,
}: {
	label: string;
	value: string;
	delta?: Delta;
	/** The one number the dashboard leads with. */
	hero?: boolean;
	className?: string;
}) => (
	<div
		className={cn(
			'flex flex-col justify-between gap-3 rounded-xl border border-line bg-white px-5 py-4',
			className,
		)}
	>
		<p className="text-sm text-muted-foreground">{label}</p>
		<p
			className={cn(
				'font-bold leading-none tracking-tight [font-stretch:112%]',
				hero ? 'text-5xl' : 'text-[28px]',
			)}
		>
			{value}
		</p>
		{delta ? <DeltaLine {...delta} /> : <span className="h-[18px]" />}
	</div>
);
