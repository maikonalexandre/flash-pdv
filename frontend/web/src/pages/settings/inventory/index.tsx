import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { CommandService } from '@/api/command-service';
import { TableService } from '@/api/table-service';
import {
	CategoriesManager,
	type CategoryKind,
} from '@/components/inventory/categories-manager';
import { OptionsManager } from '@/components/inventory/options-manager';
import { ProductsManager } from '@/components/inventory/products-manager';
import { SpotsManager } from '@/components/inventory/spots-manager';
import { SegmentedControl } from '@/components/segmented-control';
import { PageTabs, SettingsPage } from '@/components/settings-page';
import { useCategories } from '@/hooks/api/useCategories';
import { useOptionCategories, useOptions } from '@/hooks/api/useOptions';
import { useProducts } from '@/hooks/api/useProducts';

type InventoryTab =
	| 'products'
	| 'options'
	| 'categories'
	| 'tables'
	| 'commands';

const TABS: InventoryTab[] = [
	'products',
	'options',
	'categories',
	'tables',
	'commands',
];

export const Inventory = () => {
	const [params, setParams] = useSearchParams();
	const rawTab = params.get('tab') as InventoryTab | null;
	const tab: InventoryTab =
		rawTab && TABS.includes(rawTab) ? rawTab : 'products';
	const categoryKind: CategoryKind =
		params.get('kind') === 'option' ? 'option' : 'product';

	const categories = useCategories(true);
	const optionCategories = useOptionCategories(true);
	const products = useProducts({ enabled: true });
	const options = useOptions({ enabled: true });
	const tables = useQuery({ queryKey: ['tables'], queryFn: TableService.list });
	const commands = useQuery({
		queryKey: ['commands'],
		queryFn: CommandService.list,
	});

	return (
		<SettingsPage
			title="Inventário"
			description="Produtos, opções, categorias, mesas e comandas usados nas telas de venda."
			toolbar={
				<PageTabs
					label="Seções do inventário"
					value={tab}
					onChange={(next) => setParams({ tab: next }, { replace: true })}
					tabs={[
						{
							value: 'products',
							label: 'Produtos',
							count: products.data?.data.length,
						},
						{
							value: 'options',
							label: 'Opções',
							count: options.data?.data.length,
						},
						{
							value: 'categories',
							label: 'Categorias',
							count:
								categories.data && optionCategories.data
									? categories.data.data.length +
										optionCategories.data.data.length
									: undefined,
						},
						{
							value: 'tables',
							label: 'Mesas',
							count: tables.data?.data.length,
						},
						{
							value: 'commands',
							label: 'Comandas',
							count: commands.data?.data.length,
						},
					]}
				/>
			}
		>
			{tab === 'products' && <ProductsManager />}
			{tab === 'options' && <OptionsManager />}
			{tab === 'categories' && (
				<div className="flex flex-col gap-4">
					<SegmentedControl
						label="Tipo de categoria"
						value={categoryKind}
						onChange={(kind) =>
							setParams({ tab: 'categories', kind }, { replace: true })
						}
						options={[
							{
								value: 'product',
								label: 'De produtos',
								count: categories.data?.data.length,
							},
							{
								value: 'option',
								label: 'De opções',
								count: optionCategories.data?.data.length,
							},
						]}
					/>
					<CategoriesManager key={categoryKind} kind={categoryKind} />
				</div>
			)}
			{tab === 'tables' && <SpotsManager key="table" kind="table" />}
			{tab === 'commands' && <SpotsManager key="command" kind="command" />}
		</SettingsPage>
	);
};
