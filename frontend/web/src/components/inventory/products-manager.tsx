import { Package, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import type { Product } from '@/_types/product';
import { ProductCategoryFilter } from '@/components/product-category-filter';
import { Section } from '@/components/settings-page';
import { Button } from '@/components/ui/button';
import { EmptyState, SearchField } from '@/components/workspace';
import { useCategories } from '@/hooks/api/useCategories';
import { useRemoveProductMutation } from '@/hooks/api/useInventoryMutations';
import { useProducts } from '@/hooks/api/useProducts';
import { useConfirmation } from '@/hooks/useConfirmation';
import { useDebounce } from '@/hooks/useDebounce';
import { getApiErrorMessage } from '@/utils/api-error';
import { toDecimalCurrency } from '@/utils/currency';
import { ProductFormDialog } from './product-form-dialog';

export const ProductsManager = () => {
	const { requestConfirmation } = useConfirmation();
	const [isFormOpen, setIsFormOpen] = useState(false);
	const [editing, setEditing] = useState<Product | null>(null);
	const [categoryId, setCategoryId] = useState<string | undefined>();
	const [searchInput, setSearchInput] = useState('');
	const [search, setSearch] = useState('');
	const debouncedSetSearch = useDebounce(() => setSearch(searchInput), 300);

	const categories = useCategories(true);
	const products = useProducts({ categoryId, name: search, enabled: true });
	const allProducts = useProducts({ enabled: true });
	const total = allProducts.data?.data.length ?? 0;
	const removeMutation = useRemoveProductMutation();

	const list = products.data?.data ?? [];
	const filtering = !!search || !!categoryId;

	const openForm = (product: Product | null) => {
		setEditing(product);
		setIsFormOpen(true);
	};

	const handleRemove = async (id: string, name: string) => {
		const action = await requestConfirmation({
			title: `Excluir “${name}”?`,
			description:
				'O produto sai do catálogo. Pedidos que já têm esse item não mudam.',
			confirmLabel: 'Excluir produto',
			tone: 'danger',
		});
		if (action !== 'confirmed') return;
		removeMutation.mutate(id, {
			onSuccess: () => toast.success(`“${name}” excluído`),
			onError: (error) =>
				toast.error('Não foi possível excluir o produto', {
					description: getApiErrorMessage(error),
				}),
		});
	};

	return (
		<div className="flex flex-col gap-4">
			<div className="flex items-center gap-3">
				<SearchField
					className="flex-1"
					placeholder="Buscar produto pelo nome"
					value={searchInput}
					onChange={(e) => {
						setSearchInput(e.target.value);
						debouncedSetSearch();
					}}
				/>
				<Button size="lg" className="h-11" onClick={() => openForm(null)}>
					<Plus />
					Novo produto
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
						? `${list.length} de ${total} ${total === 1 ? 'produto' : 'produtos'}`
						: `${total} ${total === 1 ? 'produto' : 'produtos'}`}
				</p>
			)}

			<Section>
				{list.length ? (
					<table className="w-full text-left">
						<thead>
							<tr className="border-b border-line text-[13px] text-muted-foreground">
								<th className="px-5 py-3 font-medium">Produto</th>
								<th className="w-40 px-3 py-3 font-medium">Opções</th>
								<th className="w-32 px-3 py-3 text-right font-medium">Preço</th>
								<th className="w-24 px-3 py-3">
									<span className="sr-only">Ações</span>
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-line">
							{list.map((product) => {
								const groups = product.modifiers?.length ?? 0;
								return (
									<tr
										key={product.id}
										className="cursor-pointer transition-colors hover:bg-muted"
										onClick={() => openForm(product)}
									>
										<td className="px-5 py-3">
											<p className="font-medium">{product.name}</p>
											{product.description && (
												<p className="line-clamp-1 text-[13px] text-muted-foreground">
													{product.description}
												</p>
											)}
										</td>
										<td className="px-3 py-3 text-sm text-muted-foreground">
											{groups === 0
												? 'Sem opções'
												: groups === 1
													? '1 grupo'
													: `${groups} grupos`}
										</td>
										<td className="tabular px-3 py-3 text-right font-semibold">
											{toDecimalCurrency(product.price)}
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
												aria-label={`Editar ${product.name}`}
												className="text-muted-foreground hover:text-ink"
												onClick={() => openForm(product)}
											>
												<Pencil />
											</Button>
											<Button
												type="button"
												variant="ghost"
												size="icon-sm"
												aria-label={`Excluir ${product.name}`}
												className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
												disabled={removeMutation.isPending}
												onClick={() => handleRemove(product.id, product.name)}
											>
												<Trash2 />
											</Button>
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				) : (
					<EmptyState
						icon={Package}
						title={
							products.isLoading
								? 'Carregando…'
								: filtering
									? 'Nenhum produto encontrado'
									: 'Nenhum produto cadastrado'
						}
						description={
							products.isLoading
								? undefined
								: filtering
									? 'Mude a busca ou a categoria selecionada.'
									: 'Cadastre o primeiro produto para ele aparecer nas telas de venda.'
						}
						className="py-16"
					/>
				)}
			</Section>

			<ProductFormDialog
				open={isFormOpen}
				onOpenChange={setIsFormOpen}
				product={editing}
			/>
		</div>
	);
};
