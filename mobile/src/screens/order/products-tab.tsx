import { ScrollView, Text, View } from 'react-native';
import { useListProduct } from '../../hooks/api/useListProduct';
import { useOrderStore } from '../../store/order-store';
import { ProductCard } from './product-card';

export const ProductsTab = () => {
	const { categoryId } = useOrderStore();
	const products = useListProduct({
		categoryId: categoryId,
	});

	return (
		<View className="p-1">
			<ScrollView>
				<View className="flex-row flex-wrap">
					{products.data?.data?.length === 0 && (
						<Text className="p-2 text-xs text-zinc-400 text-center w-full font-medium">
							Não há produtos cadastrados com essa categoria!
						</Text>
					)}
					{products?.data?.data.map((p) => (
						<ProductCard key={p.id} product={p} />
					))}
				</View>
			</ScrollView>
		</View>
	);
};
