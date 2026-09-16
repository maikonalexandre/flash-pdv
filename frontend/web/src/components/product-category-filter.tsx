import { cn } from '@/lib/utils';
import type { Category } from '@/_types/category';

type ProductCategoryFilterProps = {
	categories: Category[];
	selectedCategoryId: string | undefined;
	onSelect: (categoryId: string | undefined) => void;
};

export const ProductCategoryFilter = ({
	categories,
	selectedCategoryId,
	onSelect,
}: ProductCategoryFilterProps) => {
	return (
		<div className="flex gap-2 overflow-x-auto pb-2">
			<button
				type="button"
				onClick={() => onSelect(undefined)}
				className={cn(
					'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium shadow',
					selectedCategoryId === undefined
						? 'bg-blue-500 text-white'
						: 'bg-white text-zinc-600',
				)}
			>
				Todas
			</button>
			{categories.map((category) => (
				<button
					key={category.id}
					type="button"
					onClick={() => onSelect(category.id)}
					className={cn(
						'shrink-0 rounded-full px-4 py-1.5 text-sm font-medium shadow',
						selectedCategoryId === category.id
							? 'bg-blue-500 text-white'
							: 'bg-white text-zinc-600',
					)}
				>
					{category.name}
				</button>
			))}
		</div>
	);
};
