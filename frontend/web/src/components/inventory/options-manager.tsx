import { ListChecks, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { CatalogOption } from '@/_types/option';
import { ProductCategoryFilter } from '@/components/product-category-filter';
import { Section } from '@/components/settings-page';
import { Button } from '@/components/ui/button';
import { EmptyState, SearchField } from '@/components/workspace';
import { useRemoveOptionMutation } from '@/hooks/api/useInventoryMutations';
import { useOptionCategories, useOptions } from '@/hooks/api/useOptions';
import { useConfirmation } from '@/hooks/useConfirmation';
import { useDebounce } from '@/hooks/useDebounce';
import { getApiErrorMessage } from '@/utils/api-error';
import { toDecimalCurrency } from '@/utils/currency';
import { OptionFormDialog } from './option-form-dialog';

const plural = (count: number, one: string, many: string) =>
	`${count} ${count === 1 ? one : many}`;

/** "Pizza calabresa, Pizza frango e mais 3" */
const describeUsage = (option: CatalogOption) => {
	const products = [...new Set(option.usage.map((u) => u.product_name))];
	if (products.length === 0) return 'Nenhum produto';
	if (products.length <= 2) return products.join(', ');
	return `${products.slice(0, 2).join(', ')} e mais ${products.length - 2}`;
};

export const OptionsManager = () => {
	const { requestConfirmation } = useConfirmation();
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editing, setEditing] = useState<CatalogOption | null>(null);
	const [categoryId, setCategoryId] = useState<string | undefined>();
	const [searchInput, setSearchInput] = useState('');
	const [search, setSearch] = useState('');
	const debouncedSetSearch = useDebounce(() => setSearch(searchInput), 300);

	const categories = useOptionCategories(true);
	const options = useOptions({ categoryId, name: search, enabled: true });
	const allOptions = useOptions({ enabled: true });
	const removeMutation = useRemoveOptionMutation();

	const list = options.data?.data ?? [];
	const total = allOptions.data?.data.length ?? 0;
	const filtering = !!search || !!categoryId;

	const openForm = (option: CatalogOption | null) => {
		setEditing(option);
		setIsFormOpen(true);
	};

	const handleRemove = async (option: CatalogOption) => {
		if (option.usage.length > 0) {
			toast.error(`“${option.name}” está em uso`, {
				description: `Tire a opção de ${describeUsage(option)} antes de excluir.`,
			});
			return;
		}

		const action = await requestConfirmation({
			title: `Excluir “${option.name}”?`,
			description:
				'A opção sai do cadastro. Pedidos que já têm essa opção não mudam.',
			confirmLabel: 'Excluir opção',
			tone: 'danger',
		});
		if (action !== 'confirmed') return;
		removeMutation.mutate(option.id, {
			onSuccess: () => toast.success(`“${option.name}” excluída`),
			onError: (error) =>
				toast.error('Não foi possível excluir a opção', {
					description: getApiErrorMessage(error),
				}),
		});
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center gap-3">
				<SearchField
					className="flex-1"
					placeholder="Buscar opção pelo nome"
					value={searchInput}
					onChange={(e) => {
						setSearchInput(e.target.value);
						debouncedSetSearch();
					}}
				/>
				<Button size="lg" className="h-11" onClick={() => openForm(null)}>
					<Plus />
					Nova opção
				</Button>
			</div>

			<ProductCategoryFilter
				categories={categories.data?.data ?? []}
				selectedCategoryId={categoryId}
				onSelect={setCategoryId}
			/>

			{total > 0 && (
				<p className="tabular -mb-1 text-[13px] text-muted-foreground">
					{filtering
						? `${list.length} de ${plural(total, 'opção', 'opções')}`
						: plural(total, 'opção', 'opções')}
				</p>
			)}

			<Section>
				{list.length ? (
					<table className="w-full text-left">
						<thead>
							<tr className="border-b border-line text-[13px] text-muted-foreground">
								<th className="w-[40%] px-5 py-3 font-medium">Opção</th>
								<th className="w-40 px-3 py-3 font-medium">Categoria</th>
								<th className="px-3 py-3 font-medium">Usada em</th>
								<th className="w-32 px-3 py-3 text-right font-medium">Preço</th>
								<th className="w-24 px-3 py-3">
									<span className="sr-only">Ações</span>
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-line">
							{list.map((option) => (
								<tr
									key={option.id}
									className="cursor-pointer transition-colors hover:bg-muted"
									onClick={() => openForm(option)}
								>
									<td className="px-5 py-3 font-medium">{option.name}</td>
									<td className="px-3 py-3 text-sm text-muted-foreground">
										{option.category_name}
									</td>
									<td className="max-w-0 px-3 py-3 text-sm">
										<p className="truncate">
											{option.usage.length > 0 ? (
												describeUsage(option)
											) : (
												<span className="text-muted-foreground">
													Nenhum produto
												</span>
											)}
										</p>
									</td>
									<td className="tabular px-3 py-3 text-right font-semibold">
										{option.price === 0 ? (
											<span className="font-medium text-muted-foreground">
												Grátis
											</span>
										) : (
											toDecimalCurrency(option.price)
										)}
									</td>
									{/* Row click already edits; the buttons keep both actions
									    reachable by keyboard. */}
									<td
										className="px-3 py-3 text-right whitespace-nowrap"
										onClick={(e) => e.stopPropagation()}
										onKeyDown={(e) => e.stopPropagation()}
									>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											aria-label={`Editar ${option.name}`}
											className="text-muted-foreground hover:text-ink"
											onClick={() => openForm(option)}
										>
											<Pencil />
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											aria-label={`Excluir ${option.name}`}
											className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
											disabled={removeMutation.isPending}
											onClick={() => handleRemove(option)}
										>
											<Trash2 />
										</Button>
									</td>
								</tr>
							))}
						</tbody>
					</table>
				) : (
					<EmptyState
						icon={ListChecks}
						title={
							options.isLoading
								? 'Carregando…'
								: filtering
									? 'Nenhuma opção encontrada'
									: 'Nenhuma opção cadastrada'
						}
						description={
							options.isLoading
								? undefined
								: filtering
									? 'Mude a busca ou a categoria selecionada.'
									: 'Cadastre bordas, adicionais e pontos da carne para usar nos grupos dos produtos.'
						}
						className="py-16"
					/>
				)}
			</Section>

			<OptionFormDialog
				open={isFormOpen}
				onOpenChange={setIsFormOpen}
				option={editing}
				defaultCategoryId={categoryId}
			/>
		</div>
	);
};
