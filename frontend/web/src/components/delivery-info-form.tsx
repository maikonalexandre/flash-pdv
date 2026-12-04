import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { TextInput } from '@/components/ui/text-input';
import { cn } from '@/lib/utils';

const schema = z.object({
	clientName: z.string().min(1, 'Nome é obrigatório'),
	clientPhone: z
		.string()
		.length(11, 'Telefone deve ter 11 dígitos (DDD + número)'),
	clientCpf: z
		.string()
		.length(11, 'CPF deve ter 11 dígitos')
		.optional()
		.or(z.literal('')),
	street: z.string().min(1, 'Rua é obrigatória'),
	number: z.string().min(1, 'Número é obrigatório'),
	district: z.string().min(1, 'Bairro é obrigatório'),
	city: z.string().optional(),
	state: z
		.string()
		.length(2, 'UF deve ter 2 letras')
		.optional()
		.or(z.literal('')),
	postalCode: z
		.string()
		.length(8, 'CEP deve ter 8 dígitos')
		.optional()
		.or(z.literal('')),
	reference: z.string().optional(),
});

export type DeliveryInfoFormValues = z.infer<typeof schema>;

type DeliveryInfoFormProps = {
	defaultValues?: Partial<DeliveryInfoFormValues>;
	submitLabel: string;
	isSubmitting?: boolean;
	onSubmit: (values: DeliveryInfoFormValues) => void;
	onCancel?: () => void;
	fullWidthSubmit?: boolean;
};

export const DeliveryInfoForm = ({
	defaultValues,
	submitLabel,
	isSubmitting,
	onSubmit,
	onCancel,
	fullWidthSubmit,
}: DeliveryInfoFormProps) => {
	const form = useForm<DeliveryInfoFormValues>({
		resolver: zodResolver(schema),
		defaultValues: {
			clientName: '',
			clientPhone: '',
			clientCpf: '',
			street: '',
			number: '',
			district: '',
			city: '',
			state: '',
			postalCode: '',
			reference: '',
			...defaultValues,
		},
	});

	return (
		<Form {...form}>
			<form
				onSubmit={form.handleSubmit(onSubmit)}
				className="flex flex-col gap-4"
			>
				<div className="grid grid-cols-2 gap-4">
					<TextInput
						control={form.control}
						name="clientName"
						label="Nome do cliente"
						required
					/>
					<TextInput
						control={form.control}
						name="clientPhone"
						label="Telefone"
						placeholder="11999999999"
						required
					/>
				</div>

				<TextInput
					control={form.control}
					name="clientCpf"
					label="CPF"
					placeholder="00000000000"
				/>

				<div className="grid grid-cols-[1fr_auto] gap-4">
					<TextInput
						control={form.control}
						name="street"
						label="Rua"
						required
					/>
					<TextInput
						control={form.control}
						name="number"
						label="Número"
						className="w-24"
						required
					/>
				</div>

				<div className="grid grid-cols-2 gap-4">
					<TextInput
						control={form.control}
						name="district"
						label="Bairro"
						required
					/>
					<TextInput control={form.control} name="city" label="Cidade" />
				</div>

				<div className="grid grid-cols-[80px_1fr] gap-4">
					<TextInput
						control={form.control}
						name="state"
						label="UF"
						placeholder="SP"
					/>
					<TextInput
						control={form.control}
						name="postalCode"
						label="CEP"
						placeholder="00000000"
					/>
				</div>

				<TextInput
					control={form.control}
					name="reference"
					label="Ponto de referência"
				/>

				<div
					className={cn(
						'mt-2 flex gap-2',
						fullWidthSubmit ? 'flex-col-reverse' : 'justify-end',
					)}
				>
					{onCancel && (
						<Button
							type="button"
							variant="outline"
							onClick={onCancel}
							className={cn(fullWidthSubmit && 'w-full')}
						>
							Cancelar
						</Button>
					)}
					<Button
						type="submit"
						size={fullWidthSubmit ? 'lg' : 'default'}
						disabled={isSubmitting}
						className={cn(fullWidthSubmit && 'w-full')}
					>
						{submitLabel}
					</Button>
				</div>
			</form>
		</Form>
	);
};
