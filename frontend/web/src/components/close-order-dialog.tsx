import { zodResolver } from '@hookform/resolvers/zod';
import { Banknote, CreditCard, Plus, QrCode, Trash2 } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import type { Order, PaymentMethod } from '@/_types/order';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from '@/components/ui/form';
import {
	InputGroup,
	InputGroupAddon,
	InputGroupInput,
	InputGroupText,
} from '@/components/ui/input-group';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from '@/components/ui/select';
import { toDecimalCurrency } from '@/utils/currency';

const PAYMENT_METHODS: {
	value: PaymentMethod;
	label: string;
	icon: typeof Banknote;
}[] = [
	{ value: 'DINHEIRO', label: 'Dinheiro', icon: Banknote },
	{ value: 'PIX', label: 'Pix', icon: QrCode },
	{ value: 'CARTAO_CREDITO', label: 'Cartão de crédito', icon: CreditCard },
	{ value: 'CARTAO_DEBITO', label: 'Cartão de débito', icon: CreditCard },
];

const formatCentsToBRL = (cents: number) =>
	(cents / 100).toLocaleString('pt-BR', {
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	});

type CurrencyInputProps = Omit<
	ComponentProps<typeof InputGroupInput>,
	'value' | 'onChange' | 'type'
> & {
	value: number;
	onChange: (cents: number) => void;
};

const CurrencyInput = ({ value, onChange, ...props }: CurrencyInputProps) => (
	<InputGroup>
		<InputGroupAddon>
			<InputGroupText>R$</InputGroupText>
		</InputGroupAddon>
		<InputGroupInput
			{...props}
			type="text"
			inputMode="numeric"
			value={formatCentsToBRL(value)}
			onChange={(e) => {
				const digitsOnly = e.target.value.replace(/\D/g, '');
				onChange(digitsOnly ? Number.parseInt(digitsOnly, 10) : 0);
			}}
		/>
	</InputGroup>
);

const paymentRowSchema = z
	.object({
		method: z.enum(['DINHEIRO', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'PIX']),
		amount: z.number().int().min(1, 'Informe um valor'),
		amountReceived: z.number().int().optional(),
	})
	.refine(
		(row) =>
			row.method !== 'DINHEIRO' ||
			(row.amountReceived !== undefined && row.amountReceived >= row.amount),
		{
			message: 'Valor recebido deve ser maior ou igual ao valor a pagar',
			path: ['amountReceived'],
		},
	);

const buildCloseOrderSchema = (totalInCents: number) =>
	z
		.object({
			payments: z
				.array(paymentRowSchema)
				.min(1, 'Adicione ao menos um pagamento'),
		})
		.refine(
			(data) =>
				data.payments.reduce((sum, p) => sum + p.amount, 0) === totalInCents,
			{
				message: 'A soma dos pagamentos deve ser igual ao total do pedido',
				path: ['payments'],
			},
		);

type CloseOrderFormValues = z.infer<ReturnType<typeof buildCloseOrderSchema>>;

type CloseOrderDialogProps = {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	order: Order;
	isSubmitting?: boolean;
	onSubmit: (payments: CloseOrderFormValues['payments']) => void;
};

export const CloseOrderDialog = ({
	open,
	onOpenChange,
	order,
	isSubmitting,
	onSubmit,
}: CloseOrderDialogProps) => {
	const form = useForm<CloseOrderFormValues>({
		resolver: zodResolver(buildCloseOrderSchema(order.total_price)),
		defaultValues: {
			payments: [{ method: 'PIX', amount: order.total_price }],
		},
	});

	const { fields, append, remove } = useFieldArray({
		control: form.control,
		name: 'payments',
	});

	const paymentRows = useWatch({ control: form.control, name: 'payments' });

	const informedInCents = (paymentRows ?? []).reduce(
		(sum, p) => sum + (Number(p?.amount) || 0),
		0,
	);
	const remainingInCents = order.total_price - informedInCents;

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen) {
			form.reset({ payments: [{ method: 'PIX', amount: order.total_price }] });
		}
		onOpenChange(nextOpen);
	};

	const handleSubmit = (values: CloseOrderFormValues) => {
		onSubmit(values.payments);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>Fechar pedido</DialogTitle>
					<DialogDescription>
						Informe como o cliente pagou. É possível dividir entre mais de um
						método.
					</DialogDescription>
				</DialogHeader>

				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(handleSubmit)}
						className="flex flex-col gap-4"
					>
						<div className="flex flex-col gap-3">
							{fields.map((field, index) => {
								const method = paymentRows?.[index]?.method;
								const amount = Number(paymentRows?.[index]?.amount) || 0;
								const amountReceived = Number(
									paymentRows?.[index]?.amountReceived,
								);
								const change = amountReceived - amount;

								return (
									<div
										key={field.id}
										className="rounded-lg border border-zinc-200 p-3"
									>
										<div className="flex items-start gap-2">
											<FormField
												control={form.control}
												name={`payments.${index}.method`}
												render={({ field: methodField }) => (
													<FormItem className="flex-1">
														<FormLabel className="text-zinc-700">
															Método
														</FormLabel>
														<Select
															value={methodField.value}
															onValueChange={methodField.onChange}
														>
															<FormControl>
																<SelectTrigger className="w-full">
																	<SelectValue />
																</SelectTrigger>
															</FormControl>
															<SelectContent>
																{PAYMENT_METHODS.map((m) => (
																	<SelectItem key={m.value} value={m.value}>
																		<m.icon size={14} className="text-zinc-500" />
																		{m.label}
																	</SelectItem>
																))}
															</SelectContent>
														</Select>
													</FormItem>
												)}
											/>

											<FormField
												control={form.control}
												name={`payments.${index}.amount`}
												render={({ field: amountField }) => (
													<FormItem className="flex-1">
														<FormLabel className="text-zinc-700">
															Valor
														</FormLabel>
														<FormControl>
															<CurrencyInput
																value={amountField.value}
																onChange={amountField.onChange}
															/>
														</FormControl>
														<FormMessage className="text-xs" />
													</FormItem>
												)}
											/>

											{fields.length > 1 && (
												<Button
													type="button"
													variant="ghost"
													size="icon-xs"
													className="mt-6 text-zinc-400 hover:text-destructive"
													onClick={() => remove(index)}
												>
													<Trash2 size={14} />
												</Button>
											)}
										</div>

										{method === 'DINHEIRO' && (
											<div className="mt-3">
												<FormField
													control={form.control}
													name={`payments.${index}.amountReceived`}
													render={({ field: receivedField }) => (
														<FormItem>
															<FormLabel className="text-zinc-700">
																Valor recebido
															</FormLabel>
															<FormControl>
																<CurrencyInput
																	value={receivedField.value ?? 0}
																	onChange={receivedField.onChange}
																/>
															</FormControl>
															<FormMessage className="text-xs" />
														</FormItem>
													)}
												/>

												{amountReceived > 0 && change > 0 && (
													<p className="mt-1.5 text-xs text-emerald-600">
														Troco: {toDecimalCurrency(change)}
													</p>
												)}
											</div>
										)}
									</div>
								);
							})}
						</div>

						<Button
							type="button"
							variant="outline"
							size="sm"
							className="gap-2 self-start"
							onClick={() => append({ method: 'PIX', amount: 0 })}
						>
							<Plus size={14} />
							Adicionar pagamento
						</Button>

						<div className="flex flex-col gap-1 rounded-lg bg-zinc-50 p-3 text-sm">
							<div className="flex justify-between">
								<span className="text-zinc-500">Total do pedido</span>
								<span className="font-medium text-zinc-800">
									{toDecimalCurrency(order.total_price)}
								</span>
							</div>
							<div className="flex justify-between">
								<span className="text-zinc-500">Informado</span>
								<span className="font-medium text-zinc-800">
									{toDecimalCurrency(informedInCents)}
								</span>
							</div>
							<div className="flex justify-between">
								<span className="text-zinc-500">
									{remainingInCents >= 0 ? 'Restante' : 'Excedente'}
								</span>
								<span
									className={
										remainingInCents === 0
											? 'font-medium text-emerald-600'
											: 'font-medium text-amber-600'
									}
								>
									{toDecimalCurrency(Math.abs(remainingInCents))}
								</span>
							</div>
						</div>

						{form.formState.errors.payments?.root?.message && (
							<p className="text-xs text-destructive">
								{form.formState.errors.payments.root.message}
							</p>
						)}

						<DialogFooter>
							<Button
								type="button"
								variant="outline"
								onClick={() => handleOpenChange(false)}
							>
								Cancelar
							</Button>
							<Button type="submit" disabled={isSubmitting}>
								Confirmar fechamento
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
};
