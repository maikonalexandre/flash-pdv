import { Plus, Tags, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Section } from '@/components/settings-page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { EmptyState } from '@/components/workspace';
import { useCategories } from '@/hooks/api/useCategories';
import {
	useCreateCategoryMutation,
	useCreateOptionCategoryMutation,
	useRemoveCategoryMutation,
	useRemoveOptionCategoryMutation,
} from '@/hooks/api/useInventoryMutations';
import { useOptionCategories, useOptions } from '@/hooks/api/useOptions';
import { useProducts } from '@/hooks/api/useProducts';
import { useConfirmation } from '@/hooks/useConfirmation';
import { getApiErrorMessage } from '@/utils/api-error';

export type CategoryKind = 'product' | 'option';

const COPY = {
	product: {
		placeholder: 'Ex.: Bebidas',
		listDescription:
			'Organizam o catálogo nas telas de venda e nas estatísticas.',
		removeDescription: 'Nenhum produto está nessa categoria.',
		emptyDescription:
			'Crie categorias como Lanches e Bebidas para organizar o catálogo.',
	},
	option: {
		placeholder: 'Ex.: Bordas',
		listDescription:
			'Organizam as opções na hora de montar os grupos dos produtos. Não aparecem nas telas de venda.',
		removeDescription: 'Nenhuma opção está nessa categoria.',
		emptyDescription:
			'Crie categorias como Bordas, Adicionais e Molhos antes de cadastrar opções.',
	},
} as const;

/** Product and option categories share the screen but not the data: option
 * categories never show up as filters on the sales screens. */
export const CategoriesManager = ({ kind }: { kind: CategoryKind }) => {
	const { requestConfirmation } = useConfirmation();
	const [name, setName] = useState('');
	const [description, setDescription] = useState('');
	const copy = COPY[kind];

	const productCategories = useCategories(kind === 'product');
	const optionCategories = useOptionCategories(kind === 'option');
	const createProductCategory = useCreateCategoryMutation();
	const createOptionCategory = useCreateOptionCategoryMutation();
	const removeProductCategory = useRemoveCategoryMutation();
	const removeOptionCategory = useRemoveOptionCategoryMutation();

	const categories = kind === 'product' ? productCategories : optionCategories;
	const createMutation =
		kind === 'product' ? createProductCategory : createOptionCategory;
	const removeMutation =
		kind === 'product' ? removeProductCategory : removeOptionCategory;

	const list = [...(categories.data?.data ?? [])].sort((a, b) =>
		a.name.localeCompare(b.name, 'pt-BR'),
	);

	// How many products (or options) each category holds, so the operator
	// knows what a deletion affects before trying it.
	const products = useProducts({ enabled: kind === 'product' });
	const options = useOptions({ enabled: kind === 'option' });
	const usage = new Map<string, number>();
	if (kind === 'product') {
		for (const product of products.data?.data ?? []) {
			for (const id of product.category_ids ?? []) {
				usage.set(id, (usage.get(id) ?? 0) + 1);
			}
		}
	} else {
		for (const option of options.data?.data ?? []) {
			usage.set(option.category_id, (usage.get(option.category_id) ?? 0) + 1);
		}
	}
	const usageLabel = (count: number) =>
		kind === 'product'
			? `${count} ${count === 1 ? 'produto' : 'produtos'}`
			: `${count} ${count === 1 ? 'opção' : 'opções'}`;

	const handleCreate = (event: React.FormEvent) => {
		event.preventDefault();
		const trimmed = name.trim();
		if (!trimmed) return;
		createMutation.mutate(
			{ name: trimmed, description: description.trim() || undefined },
			{
				onSuccess: () => {
					toast.success(`Categoria “${trimmed}” criada`);
					setName('');
					setDescription('');
				},
				onError: (error) =>
					toast.error('Não foi possível criar a categoria', {
						description: getApiErrorMessage(error),
					}),
			},
		);
	};

	const handleRemove = async (id: string, categoryName: string) => {
		const count = usage.get(id) ?? 0;

		// Every option needs a category, so the backend refuses this anyway.
		if (kind === 'option' && count > 0) {
			toast.error(`“${categoryName}” tem ${usageLabel(count)}`, {
				description:
					'Mova as opções para outra categoria ou exclua-as antes de excluir a categoria.',
			});
			return;
		}

		const action = await requestConfirmation({
			title: `Excluir a categoria “${categoryName}”?`,
			description:
				kind === 'product' && count > 0
					? `${usageLabel(count)} ${count === 1 ? 'fica' : 'ficam'} sem essa categoria. Eles continuam cadastrados e à venda.`
					: copy.removeDescription,
			confirmLabel: 'Excluir',
			tone: 'danger',
		});
		if (action !== 'confirmed') return;
		removeMutation.mutate(id, {
			onSuccess: () => toast.success(`Categoria “${categoryName}” excluída`),
			onError: (error) =>
				toast.error('Não foi possível excluir a categoria', {
					description: getApiErrorMessage(error),
				}),
		});
	};

	return (
		<div className="grid grid-cols-[320px_1fr] items-start gap-5 2xl:grid-cols-[380px_1fr] 2xl:gap-6">
			<Section title="Nova categoria">
				<form onSubmit={handleCreate} className="flex flex-col gap-4 p-5">
					<div className="flex flex-col gap-2">
						<Label htmlFor="category-name">
							Nome<span className="text-destructive">*</span>
						</Label>
						<Input
							id="category-name"
							placeholder={copy.placeholder}
							value={name}
							onChange={(e) => setName(e.target.value)}
						/>
					</div>
					<div className="flex flex-col gap-2">
						<Label htmlFor="category-description">Descrição</Label>
						<Input
							id="category-description"
							placeholder="Opcional"
							value={description}
							onChange={(e) => setDescription(e.target.value)}
						/>
					</div>
					<Button
						type="submit"
						disabled={!name.trim() || createMutation.isPending}
					>
						<Plus />
						Criar categoria
					</Button>
				</form>
			</Section>

			<Section
				title="Categorias cadastradas"
				description={list.length ? copy.listDescription : undefined}
			>
				{list.length ? (
					<ul className="divide-y divide-line">
						{list.map((category) => (
							<li
								key={category.id}
								className="flex items-center gap-4 px-5 py-3"
							>
								<div className="min-w-0 flex-1">
									<p className="font-medium">
										{category.name}
										<span className="tabular ml-2 text-[13px] font-normal text-muted-foreground">
											{usageLabel(usage.get(category.id) ?? 0)}
										</span>
									</p>
									{category.description && (
										<p className="truncate text-[13px] text-muted-foreground">
											{category.description}
										</p>
									)}
								</div>
								<Button
									type="button"
									variant="ghost"
									size="icon-sm"
									aria-label={`Excluir ${category.name}`}
									className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
									disabled={removeMutation.isPending}
									onClick={() => handleRemove(category.id, category.name)}
								>
									<Trash2 />
								</Button>
							</li>
						))}
					</ul>
				) : (
					<EmptyState
						icon={Tags}
						title={
							categories.isLoading ? 'Carregando…' : 'Nenhuma categoria ainda'
						}
						description={
							categories.isLoading ? undefined : copy.emptyDescription
						}
						className="py-16"
					/>
				)}
			</Section>
		</div>
	);
};
