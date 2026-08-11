import Lucide from '@react-native-vector-icons/lucide';
import { useNavigation } from '@react-navigation/native';
import {
	Pressable,
	ScrollView,
	Text,
	TouchableOpacity,
	View,
} from 'react-native';
import { useAddProductMutation } from '../../hooks/api/useAddProductMutation';
import { useOrderStore } from '../../store/order-store';
import { toDecimalCurrency } from '../../utils/currency';

export const OrderTab = () => {
	const navigation = useNavigation();
	const { currentOrder: order, products, actions } = useOrderStore();
	const { trigger } = useAddProductMutation({
		orderId: order?.id ?? '',
	});

	const handleSubmitProducts = async () => {
		if (products.length === 0) return;
		try {
			await trigger(products);
			actions.clearProducts();
			navigation.navigate('Home');
		} catch (error) {
			console.log('Something goes wrong', error);
		}
	};

	return (
		<View className="flex-1 p-2">
			<ScrollView>
				<Pressable onPress={() => navigation.navigate('OrderDetails')}>
					<View className="p-2 rounded-lg bg-blue-100 mt-1">
						<View className="flex-row justify-between">
							{order?.type === 'MESA' && (
								<Text className="font-medium">Mesa {order?.table_number}</Text>
							)}

							{order?.type === 'COMANDA' && (
								<Text className="font-medium">
									Comanda {order?.command_number}
								</Text>
							)}
							<Text className="font-medium">
								{toDecimalCurrency(order?.total_price ?? 0)}
							</Text>
						</View>
						<View className="mt-2">
							<View className="flex-row justify-between">
								<View className="flex-row gap-1">
									<Text className="text-xs font-medium">Pedido:</Text>
									<Text className="text-xs text-zinc-600 font-extralight">
										{toDecimalCurrency(order?.subtotal ?? 0)}
									</Text>
								</View>

								<View className="flex-row gap-1">
									<Text className="text-xs font-medium">Desconto:</Text>
									<Text className="text-xs text-zinc-600 font-extralight">
										{toDecimalCurrency(order?.discount ?? 0)}
									</Text>
								</View>
							</View>

							<View className="flex-row justify-between mt-0.5">
								<View className="flex-row gap-1">
									<Text className="text-xs font-medium">Tax. Ser:</Text>
									<Text className="text-xs text-zinc-600 font-extralight">
										{toDecimalCurrency(order?.service_tax ?? 0)}
									</Text>
								</View>
							</View>
						</View>
					</View>
				</Pressable>

				<View className="flex-row mt-2 border-b border-b-zinc-200">
					<Text className="w-4/6 text-zinc-600">Produto</Text>
					<Text className="w-1/6 text-zinc-600">Qtd.</Text>
					<Text className="w-1/6 text-zinc-600">Preço</Text>
				</View>

				{products.map((p) => {
					return (
						<TouchableOpacity
							key={`${p.group_key}-${p.id}`}
							onPress={() => {
								actions.removeProduct(p.group_key);
							}}
						>
							<View className="flex-row py-1 items-end">
								<View className="w-4/6 flex-row gap-2 items-center-safe">
									<Lucide name="circle-x" color="red" size={16} />
									<Text className="text-zinc-600">{p.name}</Text>
								</View>
								<Text className="w-1/6 text-zinc-600">{p.amount}x</Text>
								<Text className="w-1/6 text-zinc-600">
									{((p.price * p.amount) / 100).toFixed(2).replace('.', ',')}
								</Text>
							</View>

							{p?.options?.map((op) => {
								return (
									<View key={op.id} className="flex-row">
										<Text className="text-xs text-zinc-400 w-4/6 pl-4">
											- {op.name}
										</Text>
										<Text className="text-xs font-extralight text-zinc-400 w-1/6">
											{p.amount}x
										</Text>
										<Text className="text-xs font-extralight text-zinc-400">
											{((op.price * p.amount) / 100)
												.toFixed(2)
												.replace('.', ',')}
										</Text>
									</View>
								);
							})}
						</TouchableOpacity>
					);
				})}
			</ScrollView>
			<TouchableOpacity
				onPress={handleSubmitProducts}
				className="bg-emerald-500 p-2 rounded-lg items-center"
			>
				<Text className="text-zinc-50 font-semibold">Confirmar</Text>
			</TouchableOpacity>
		</View>
	);
};
