import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { useCategory } from '../../hooks/api/useCategory';
import { useOrderStoreActions } from '../../store/order-store';
import { useTabStore } from './tab-store';

export const CategoriesTab = () => {
	const categories = useCategory();
	const { setCategoryId } = useOrderStoreActions();
	const { setIndex } = useTabStore();

	return (
		<View className="p-1">
			<ScrollView>
				<View className="flex-row flex-wrap">
					<View className="w-1/3 p-1">
						<TouchableOpacity
							onPress={() => {
								setCategoryId('');
								setIndex(1);
							}}
							className="p-2 py-3 bg-zinc-200 rounded justify-center"
						>
							<Text className="text-center">Todas</Text>
						</TouchableOpacity>
					</View>
					{categories.data?.data.map((category) => (
						<View className="w-1/3 p-1" key={category.id}>
							<TouchableOpacity
								onPress={() => {
									setCategoryId(category.id);
									setIndex(1);
								}}
								className="p-2 py-3 bg-zinc-200 rounded justify-center"
							>
								<Text className="text-center">{category.name}</Text>
							</TouchableOpacity>
						</View>
					))}
				</View>
			</ScrollView>
		</View>
	);
};
