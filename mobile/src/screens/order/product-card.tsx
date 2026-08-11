import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import {
	Modal,
	ScrollView,
	Text,
	TouchableOpacity,
	TouchableWithoutFeedback,
	View,
} from 'react-native';
import z from 'zod';
import type { Product } from '../../_types/product';
import { TextInput } from '../../components/ui/text-input';
import {
	type OrderProductOption,
	useOrderStore,
} from '../../store/order-store';
import { ModifiersCard } from './modifiers-card';

const schema = z.object({
	amount: z.coerce.number(),

	notes: z.string().optional(),

	modifiers: z.record(
		z.string(),

		z.array(
			z.object({
				id: z.string(),
				name: z.string(),
				price: z.number(),
			}),
		),
	),
});

export const ProductCard = ({ product }: { product: Product }) => {
	const { actions, products: selectedProducts } = useOrderStore();
	const [visible, setVisible] = useState<boolean>(false);

	const getSelectedProductAmount = (id: string) => {
		const group = selectedProducts.filter((p) => p.id === id);

		return group.reduce((acc, cur) => {
			return acc + cur.amount;
		}, 0);
	};

	const form = useForm({
		resolver: zodResolver(schema),
		defaultValues: {
			amount: 1,
			notes: '',
			modifiers: {},
		},
	});

	const onSubmit = (data: z.infer<typeof schema>, p: Product) => {
		const options: OrderProductOption[] = [];

		Object.values(data.modifiers).forEach((e) => {
			e.forEach((op) => {
				options.push({
					id: op.id,
					name: op.name,
					price: op.price,
				});
			});
		});

		actions.addProduct({
			amount: data.amount,
			id: p.id,
			name: p.name,
			price: p.price,
			description: p.description,
			options: options,
		});

		setVisible(false);

		form.reset({
			amount: 1,
			notes: '',
			modifiers: {},
		});
	};

	const handlePress = (p: Product) => {
		actions.addProduct({
			amount: 1,
			id: p.id,
			name: p.name,
			price: p.price,
			description: p.description,
		});
	};

	return (
		<>
			<View className="w-1/3 p-1">
				<TouchableOpacity
					onPress={() => handlePress(product)}
					onLongPress={() => setVisible(true)}
					delayLongPress={500}
					className="p-2 py-3 bg-zinc-200 rounded justify-center relative"
				>
					<Text className="text-center">{product.name}</Text>
					{getSelectedProductAmount(product.id) > 0 && (
						<Text className="absolute text-xs left-1 bottom-0.5 rounded-full bg-zinc-300 h-4 w-4 text-center">
							{getSelectedProductAmount(product.id)}
						</Text>
					)}
				</TouchableOpacity>
			</View>
			<Modal
				transparent
				animationType="fade"
				visible={visible}
				onRequestClose={() => setVisible(false)}
			>
				<View className="flex-1 justify-center p-4">
					<TouchableWithoutFeedback onPress={() => setVisible(false)}>
						<View className="absolute inset-0 bg-black/30" />
					</TouchableWithoutFeedback>

					<View className="bg-zinc-50 shadow-lg p-6 rounded-lg">
						<Text className="font-medium mb-2">{product.name}</Text>

						<ScrollView>
							<View className="gap-1.5 mb-4">
								<TextInput
									control={form.control}
									name="amount"
									label="Quantidade"
									className="border-b border-b-zinc-200"
								/>

								<TextInput
									control={form.control}
									name="notes"
									label="Observação"
									className="border-b border-b-zinc-200"
								/>
							</View>

							{visible &&
								product.modifiers.map((m) => {
									return (
										<Controller
											key={m.id}
											control={form.control}
											name={`modifiers.${m.id}`}
											defaultValue={[]}
											render={({ field }) => (
												<ModifiersCard
													modifier={m}
													value={field.value || []}
													onChange={field.onChange}
												/>
											)}
										/>
									);
								})}
						</ScrollView>

						<View className="flex-row justify-end gap-4 mt-6">
							<TouchableOpacity onPress={() => setVisible(false)}>
								<Text>Cancelar</Text>
							</TouchableOpacity>
							<TouchableOpacity
								onPress={form.handleSubmit((data) => onSubmit(data, product))}
							>
								<Text>Confirmar</Text>
							</TouchableOpacity>
						</View>
					</View>
				</View>
			</Modal>
		</>
	);
};
