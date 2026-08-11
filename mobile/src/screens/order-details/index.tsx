import { Text, View } from 'react-native';
import { useCurrentOrder } from '../../store/order-store';
import { cn } from '../../utils/cn';
import { toDecimalCurrency } from '../../utils/currency';

export const OrderDetailsScreen = () => {
	const order = useCurrentOrder();
	return (
		<View className="mt-2">
			<View className="bg-amber-100 p-2 px-3 rounded-lg shadow">
				<Text className="font-medium">DETALHES DO PEDIDO ---</Text>

				<View className="flex-row gap-2 mt-2">
					<Text className="text-xs font-medium">Total</Text>
					<Text className="text-xs">
						{toDecimalCurrency(order?.total_price ?? 0)}
					</Text>
				</View>

				<View className="flex-row gap-2">
					<Text className="text-xs font-medium">Tax. Ser.</Text>
					<Text className="text-xs">
						{toDecimalCurrency(order?.service_tax ?? 0)}
					</Text>
				</View>

				<View className="flex-row gap-2">
					<Text className="text-xs font-medium">Desconto</Text>
					<Text className="text-xs">
						{toDecimalCurrency(order?.discount ?? 0)}
					</Text>
				</View>

				<View className="border-b border-dashed mt-3 border-zinc-300" />
				<Text className="font-medium mt-2 text-zinc-700">PRODUTOS</Text>
				<View className="mt-2">
					{order?.items &&
						order.items.length > 0 &&
						order?.items.map((item, _i) => {
							return (
								<View
									key={item.id}
									className={cn(
										item.options?.length &&
											item.options?.length > 0 &&
											'mb-1.5',
									)}
								>
									<View className="flex-row gap-2">
										<Text className="text-xs">- {item.amount ?? '1'}x</Text>
										<Text className="text-xs">{item.name}</Text>
										<Text className="text-xs">
											{toDecimalCurrency(item.total_price)}
										</Text>
									</View>

									{item?.options?.map((op) => {
										return (
											<View key={op.id} className="flex-row gap-2 ml-2">
												<Text className="text-xs text-zinc-700">
													- {op.name}
												</Text>
												<Text className="text-xs font-extralight text-zinc-700">
													{toDecimalCurrency(op.price * item.amount)}
												</Text>
											</View>
										);
									})}
								</View>
							);
						})}
				</View>
			</View>
		</View>
	);
};
