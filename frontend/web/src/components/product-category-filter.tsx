import type { Category } from '@/_types/category';
import { cn } from '@/lib/utils';

type ProductCategoryFilterProps = {
	categories: Category[];
	selectedCategoryId: string | undefined;
	onSelect: (categoryId: string | undefined) => void;
	/** `wrap` breaks into rows (scrolling vertically past two) for narrow
	 * places like dialogs; `scroll` keeps one row that scrolls sideways. */
	layout?: 'scroll' | 'wrap';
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
	layout = 'scroll',
}: ProductCategoryFilterProps) => {
	return (
		<div
			className={cn(
				'scroll-thin flex gap-2',
				layout === 'scroll'
					? 'overflow-x-auto pb-2'
					: 'max-h-20 flex-wrap overflow-y-auto pr-1',
			)}
		>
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
