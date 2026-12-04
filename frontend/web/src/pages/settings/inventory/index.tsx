import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { CommandService } from '@/api/command-service';
import { TableService } from '@/api/table-service';
import { CategoriesManager } from '@/components/inventory/categories-manager';
import { ProductsManager } from '@/components/inventory/products-manager';
import { SpotsManager } from '@/components/inventory/spots-manager';
import { PageTabs, SettingsPage } from '@/components/settings-page';
import { useCategories } from '@/hooks/api/useCategories';
import { useProducts } from '@/hooks/api/useProducts';

type InventoryTab = 'products' | 'categories' | 'tables' | 'commands';

const TABS: InventoryTab[] = ['products', 'categories', 'tables', 'commands'];

export const Inventory = () => {
	const [params, setParams] = useSearchParams();
	const rawTab = params.get('tab') as InventoryTab | null;
	const tab: InventoryTab =
		rawTab && TABS.includes(rawTab) ? rawTab : 'products';

	const categories = useCategories(true);
	const products = useProducts({ enabled: true });
	const tables = useQuery({ queryKey: ['tables'], queryFn: TableService.list });
	const commands = useQuery({
		queryKey: ['commands'],
		queryFn: CommandService.list,
	});

	return (
		<SettingsPage
			title="Inventário"
			description="Produtos, categorias, mesas e comandas usados nas telas de venda."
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
							value: 'categories',
							label: 'Categorias',
							count: categories.data?.data.length,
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
			{tab === 'categories' && <CategoriesManager />}
			{tab === 'tables' && <SpotsManager key="table" kind="table" />}
			{tab === 'commands' && <SpotsManager key="command" kind="command" />}
		</SettingsPage>
	);
};
