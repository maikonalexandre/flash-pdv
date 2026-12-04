import { cn } from '@/lib/utils';

/** Small pill switch for two to four views of the same content. */
export const SegmentedControl = <T extends string>({
	value,
	options,
	onChange,
	label,
}: {
	value: T;
	options: { value: T; label: string; count?: number }[];
	onChange: (value: T) => void;
	label: string;
}) => (
	<fieldset className="flex w-fit rounded-lg bg-secondary p-0.5">
		<legend className="sr-only">{label}</legend>
		{options.map((o) => (
			<button
				key={o.value}
				type="button"
				aria-pressed={value === o.value}
				onClick={() => onChange(o.value)}
				className={cn(
					'flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40',
					value === o.value
						? 'bg-white text-ink shadow-[0_1px_2px_rgb(24_34_30/0.12)]'
						: 'text-muted-foreground hover:text-ink',
				)}
			>
				{o.label}
				{o.count !== undefined && (
					<span className="tabular text-xs text-muted-foreground">
						{o.count}
					</span>
				)}
			</button>
		))}
	</fieldset>
);
