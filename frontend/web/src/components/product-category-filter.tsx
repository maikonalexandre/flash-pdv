import type { Category } from '@/_types/category';
import { cn } from '@/lib/utils';

type ProductCategoryFilterProps = {
	categories: Category[];
	selectedCategoryId: string | undefined;
	onSelect: (categoryId: string | undefined) => void;
};

const Chip = ({
	active,
	onClick,
	children,
}: {
	active: boolean;
	onClick: () => void;
	children: React.ReactNode;
}) => (
	<button
		type="button"
		onClick={onClick}
		aria-pressed={active}
		className={cn(
			'h-9 shrink-0 rounded-lg border px-3.5 text-sm font-medium outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40',
			active
				? 'border-primary bg-primary/10 text-primary'
				: 'border-line bg-white text-ink hover:border-[#bcc4b9]',
		)}
	>
		{children}
	</button>
);

export const ProductCategoryFilter = ({
	categories,
	selectedCategoryId,
	onSelect,
}: ProductCategoryFilterProps) => {
	// Chips break into rows; past two rows the list scrolls vertically, so a
	// scrollbar never sits over the chips.
	return (
		<div className="scroll-thin flex max-h-20 flex-wrap gap-2 overflow-y-auto pr-1">
			<Chip
				active={selectedCategoryId === undefined}
				onClick={() => onSelect(undefined)}
			>
				Todas
			</Chip>
			{categories.map((category) => (
				<Chip
					key={category.id}
					active={selectedCategoryId === category.id}
					onClick={() => onSelect(category.id)}
				>
					{category.name}
				</Chip>
			))}
		</div>
	);
};
