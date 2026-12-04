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
import { cn } from '@/lib/utils';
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
					<DialogTitle>Fechar conta</DialogTitle>
					<DialogDescription>
						Informe como o cliente pagou. Dá para dividir entre mais de uma
						forma de pagamento.
					</DialogDescription>
				</DialogHeader>

				<div className="flex items-baseline justify-between rounded-xl border border-line bg-muted px-5 py-4">
					<span className="text-sm text-muted-foreground">Total a receber</span>
					<span className="figure text-[32px] font-bold leading-none">
						{toDecimalCurrency(order.total_price)}
					</span>
				</div>

				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(handleSubmit)}
						className="flex flex-col gap-4"
					>
						<div className="scroll-thin -mx-1 flex max-h-[38vh] flex-col gap-2.5 overflow-y-auto px-1">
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
										className="rounded-xl border border-line bg-muted p-3"
									>
										<div className="flex items-start gap-2">
											<FormField
												control={form.control}
												name={`payments.${index}.method`}
												render={({ field: methodField }) => (
													<FormItem className="flex-1">
														<FormLabel>Forma de pagamento</FormLabel>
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
																		<m.icon size={14} />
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
														<FormLabel>Valor</FormLabel>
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
													aria-label="Remover pagamento"
													className="mt-[26px] size-10 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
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
															<FormLabel>Valor recebido em dinheiro</FormLabel>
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
													<p className="mt-2 flex items-baseline justify-between rounded-lg bg-white px-3 py-2 text-sm">
														<span className="text-muted-foreground">Troco</span>
														<span className="figure text-lg font-bold text-success">
															{toDecimalCurrency(change)}
														</span>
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
							onClick={() =>
								append({
									method: 'PIX',
									amount: Math.max(remainingInCents, 0),
								})
							}
						>
							<Plus size={14} />
							Dividir pagamento
						</Button>

						<div className="flex items-center justify-between gap-4 border-t border-line pt-4 text-sm">
							<span className="text-muted-foreground">
								Informado{' '}
								<strong className="tabular font-semibold text-ink">
									{toDecimalCurrency(informedInCents)}
								</strong>
							</span>
							<span
								className={cn(
									'tabular rounded-md px-2 py-1 font-semibold',
									remainingInCents === 0
										? 'bg-primary/10 text-primary'
										: 'bg-busy-soft text-busy-ink',
								)}
							>
								{remainingInCents === 0
									? 'Valor completo'
									: `${remainingInCents > 0 ? 'Faltam' : 'Sobram'} ${toDecimalCurrency(Math.abs(remainingInCents))}`}
							</span>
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
								size="lg"
								onClick={() => handleOpenChange(false)}
							>
								Voltar
							</Button>
							<Button
								type="submit"
								size="lg"
								className="min-w-48"
								disabled={isSubmitting}
							>
								Fechar conta
							</Button>
						</DialogFooter>
					</form>
				</Form>
			</DialogContent>
		</Dialog>
	);
};
