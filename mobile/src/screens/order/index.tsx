import type { StaticScreenProps } from '@react-navigation/native';
import { useWindowDimensions } from 'react-native';
import { SceneMap, TabBar, TabView } from 'react-native-tab-view';
import { CategoriesTab } from './categories-tab';
import { OrderTab } from './order-tab';
import { ProductsTab } from './products-tab';
import { useTabStore } from './tab-store';

const renderScene = SceneMap({
	categories_tab: CategoriesTab,
	products_tab: ProductsTab,
	order_tab: OrderTab,
});

const routes = [
	{ key: 'categories_tab', title: 'Categorias' },
	{ key: 'products_tab', title: 'Produtos' },
	{ key: 'order_tab', title: 'Pedido' },
];

type Props = StaticScreenProps<{
	number: string;
}>;

export default function OrderScreen(_props: Props) {
	const layout = useWindowDimensions();
	const { index, setIndex } = useTabStore();

	return (
		<TabView
			navigationState={{ index, routes }}
			renderScene={renderScene}
			onIndexChange={setIndex}
			initialLayout={{ width: layout.width }}
			renderTabBar={(props) => (
				<TabBar
					{...props}
					style={{ backgroundColor: '#f1f1f1', elevation: 0, shadowOpacity: 0 }}
					activeColor="#c2410c"
					inactiveColor="#6b7280"
					indicatorStyle={{ backgroundColor: '#c2410c' }}
				/>
			)}
		/>
	);
}
