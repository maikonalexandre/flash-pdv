import { ListChecks, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { CatalogOption } from '@/_types/option';
import { ProductCategoryFilter } from '@/components/product-category-filter';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState, SearchField } from '@/components/workspace';
import { useOptionCategories, useOptions } from '@/hooks/api/useOptions';
import { cn } from '@/lib/utils';
import { toDecimalCurrency } from '@/utils/currency';
import { OptionFormDialog } from './option-form-dialog';

const normalize = (text: string) =>
	text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase();

export const formatOptionPrice = (price: number) =>
	price === 0 ? 'Grátis' : `+ ${toDecimalCurrency(price)}`;

/**
 * Picks catalog options for one group of a product. Options already used in
 * another group of the same product are shown but can't be picked: an option
 * appears once per product, so an order knows which group it counts for.
 */
export const OptionPickerDialog = ({
	open,
	onOpenChange,
	groupName,
	selectedIds,
	blockedIds,
	onConfirm,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	groupName: string;
	selectedIds: string[];
	blockedIds: Set<string>;
	onConfirm: (ids: string[]) => void;
}) => {
	const [draft, setDraft] = useState<string[]>([]);
	const [search, setSearch] = useState('');
	const [categoryId, setCategoryId] = useState<string | undefined>();
	const [isCreating, setIsCreating] = useState(false);

	const categories = useOptionCategories(open);
	const options = useOptions({ enabled: open });

	// biome-ignore lint/correctness/useExhaustiveDependencies: start from the group's current choice each time it opens
	useEffect(() => {
		if (!open) return;
		setDraft(selectedIds);
		setSearch('');
	}, [open]);

	const query = normalize(search.trim());
	const list = (options.data?.data ?? []).filter(
		(o) =>
			(!categoryId || o.category_id === categoryId) &&
			(!query || normalize(o.name).includes(query)),
	);

	// New picks go to the end, keeping the order already set for the group.
	const toggle = (id: string, checked: boolean) =>
		setDraft((current) =>
			checked ? [...current, id] : current.filter((d) => d !== id),
		);

	const handleCreated = (option: CatalogOption) => {
		setDraft((current) => [...current, option.id]);
		setCategoryId(option.category_id);
		setSearch('');
	};

	return (
		<>
			<Dialog open={open} onOpenChange={onOpenChange}>
				<DialogContent className="flex h-[min(640px,85vh)] flex-col gap-0 p-0 sm:max-w-xl">
					<DialogHeader className="shrink-0 px-6 pt-6 pb-4">
						<DialogTitle>
							Opções de {groupName.trim() ? `“${groupName.trim()}”` : 'grupo'}
						</DialogTitle>
						<DialogDescription>
							Marque as opções que o cliente pode escolher neste grupo. O preço
							vem do cadastro de opções.
						</DialogDescription>
					</DialogHeader>

					<div className="flex shrink-0 flex-col gap-3 px-6 pb-4">
						<SearchField
							autoFocus
							placeholder="Buscar opção"
							value={search}
							onChange={(e) => setSearch(e.target.value)}
						/>
						<ProductCategoryFilter
							categories={categories.data?.data ?? []}
							selectedCategoryId={categoryId}
							onSelect={setCategoryId}
							layout="wrap"
						/>
					</div>

					<div className="scroll-thin min-h-0 flex-1 overflow-y-auto border-t border-line">
						{list.length ? (
							<ul className="divide-y divide-line">
								{list.map((option) => {
									const blocked =
										blockedIds.has(option.id) && !draft.includes(option.id);
									const checked = draft.includes(option.id);
									return (
										<li key={option.id}>
											<label
												htmlFor={`pick-${option.id}`}
												className={cn(
													'flex items-center gap-3 px-6 py-3',
													blocked
														? 'cursor-not-allowed opacity-55'
														: 'cursor-pointer hover:bg-muted',
												)}
											>
												<Checkbox
													id={`pick-${option.id}`}
													checked={checked}
													disabled={blocked}
													onCheckedChange={(next) => toggle(option.id, !!next)}
												/>
												<span className="min-w-0 flex-1">
													<span className="block truncate font-medium">
														{option.name}
													</span>
													<span className="block text-[13px] text-muted-foreground">
														{blocked
															? `${option.category_name} · já está em outro grupo`
															: option.category_name}
													</span>
												</span>
												<span className="tabular shrink-0 text-sm font-semibold">
													{formatOptionPrice(option.price)}
												</span>
											</label>
										</li>
									);
								})}
							</ul>
						) : (
							<EmptyState
								icon={ListChecks}
								title={
									options.isLoading
										? 'Carregando…'
										: search || categoryId
											? 'Nenhuma opção encontrada'
											: 'Nenhuma opção cadastrada'
								}
								description={
									options.isLoading
										? undefined
										: 'Cadastre a opção aqui mesmo, em “Nova opção”.'
								}
								className="py-14"
							/>
						)}
					</div>

					<DialogFooter className="shrink-0 items-center border-t border-line px-6 py-4 sm:justify-between">
						<Button
							type="button"
							variant="ghost"
							className="text-primary hover:text-primary"
							onClick={() => setIsCreating(true)}
						>
							<Plus />
							Nova opção
						</Button>
						<div className="flex gap-2">
							<Button
								type="button"
								variant="outline"
								onClick={() => onOpenChange(false)}
							>
								Cancelar
							</Button>
							<Button
								type="button"
								className="min-w-36"
								onClick={() => {
									onConfirm(draft);
									onOpenChange(false);
								}}
							>
								{draft.length
									? `Usar ${draft.length} ${draft.length === 1 ? 'opção' : 'opções'}`
									: 'Usar nenhuma'}
							</Button>
						</div>
					</DialogFooter>
				</DialogContent>
			</Dialog>

			<OptionFormDialog
				open={isCreating}
				onOpenChange={setIsCreating}
				defaultCategoryId={categoryId}
				withGroups={false}
				onCreated={handleCreated}
			/>
		</>
	);
};
