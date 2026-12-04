import { format } from 'date-fns';
import { CalendarDays, Check } from 'lucide-react';
import { useState } from 'react';
import type { DateRange } from 'react-day-picker';
import { ptBR } from 'react-day-picker/locale';
import { Button, buttonVariants } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import type { Period, PeriodPreset } from '@/utils/statistics';

const PRESETS: { value: Exclude<PeriodPreset, 'custom'>; label: string }[] = [
	{ value: 'today', label: 'Hoje' },
	{ value: '7d', label: '7 dias' },
	{ value: '30d', label: '30 dias' },
	{ value: 'month', label: 'Este mês' },
];

const formatRange = ({ from, to }: Period) =>
	format(from, 'dd/MM') === format(to, 'dd/MM')
		? format(from, 'dd/MM/yyyy')
		: `${format(from, 'dd/MM')} a ${format(to, 'dd/MM')}`;

export const PeriodFilter = ({
	preset,
	period,
	onPreset,
	onCustom,
}: {
	preset: PeriodPreset;
	period: Period;
	onPreset: (preset: Exclude<PeriodPreset, 'custom'>) => void;
	onCustom: (range: { from: Date; to: Date }) => void;
}) => {
	const [open, setOpen] = useState(false);
	const [draft, setDraft] = useState<DateRange | undefined>();

	return (
		<div className="flex items-center gap-2">
			<div className="flex rounded-lg border border-line bg-white p-1">
				{PRESETS.map((p) => (
					<button
						key={p.value}
						type="button"
						aria-pressed={preset === p.value}
						onClick={() => onPreset(p.value)}
						className={cn(
							'h-8 rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40',
							preset === p.value
								? 'bg-primary/10 text-primary'
								: 'text-muted-foreground hover:bg-muted hover:text-ink',
						)}
					>
						{p.label}
					</button>
				))}
			</div>

			<Popover
				open={open}
				onOpenChange={(next) => {
					setOpen(next);
					if (next) setDraft({ from: period.from, to: period.to });
				}}
			>
				{/* The trigger renders its own <button>: Radix needs a ref to it to
				    place the calendar, and the shared Button doesn't forward refs. */}
				<PopoverTrigger
					className={cn(
						buttonVariants({ variant: 'outline' }),
						preset === 'custom' &&
							'border-primary bg-primary/10 text-primary hover:bg-primary/15',
					)}
				>
					<CalendarDays />
					{preset === 'custom' ? formatRange(period) : 'Escolher período'}
				</PopoverTrigger>
				<PopoverContent
					align="start"
					className="w-auto rounded-xl p-0 shadow-[0_12px_32px_-12px_rgb(24_34_30/0.28)]"
				>
					<Calendar
						mode="range"
						locale={ptBR}
						numberOfMonths={2}
						defaultMonth={draft?.from}
						selected={draft}
						onSelect={setDraft}
						disabled={{ after: new Date() }}
					/>
					<div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
						<p className="text-[13px] text-muted-foreground">
							{draft?.from
								? formatRange({
										from: draft.from,
										to: draft.to ?? draft.from,
									})
								: 'Escolha o primeiro e o último dia'}
						</p>
						<Button
							size="sm"
							disabled={!draft?.from}
							onClick={() => {
								if (!draft?.from) return;
								onCustom({ from: draft.from, to: draft.to ?? draft.from });
								setOpen(false);
							}}
						>
							<Check />
							Aplicar
						</Button>
					</div>
				</PopoverContent>
			</Popover>
		</div>
	);
};
