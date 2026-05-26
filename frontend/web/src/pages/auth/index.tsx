import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import z from 'zod';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { TextInput } from '@/components/ui/text-input';
import { useLoginMutation } from '@/hooks/api/useLoginMutation';

const schema = z.object({
	username: z.string('Username é um campo obrigatório!'),
	password: z.string('Senha é um campo obrigatório!'),
});

export const Auth = () => {
	const { mutate } = useLoginMutation();
	const form = useForm({
		resolver: zodResolver(schema),
	});

	const onSubmit = async (data: z.infer<typeof schema>) => {
		mutate({ login: data.username, pin: data.password });
	};

	return (
		<div className="flex flex-1 items-center justify-center bg-neutral-50">
			<div className="shadow-lg rounded-lg p-8 flex border-l-4 border-t-4 border-lime-200 bg-white">
				<div className="w-1/2">
					<span className="font-bold text-lg">FlashPDV</span>
					<span className="text-xs text-zinc-600 block mt-1">
						Faça o login para ter acesso ao sistema!
					</span>
				</div>
				<div>
					<Form {...form}>
						<form onSubmit={form.handleSubmit(onSubmit)}>
							<TextInput
								name="username"
								control={form.control}
								label="Usuário"
								required
							/>
							<div className="p-2" />
							<TextInput
								type="password"
								name="password"
								control={form.control}
								label="Senha"
								required
							/>

							<Button
								type="submit"
								variant="secondary"
								className="mt-4 p-2 rounded w-full"
							>
								Confirmar
							</Button>
						</form>
					</Form>
				</div>
			</div>
		</div>
	);
};
