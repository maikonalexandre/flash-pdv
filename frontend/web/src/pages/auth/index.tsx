import { zodResolver } from '@hookform/resolvers/zod';

import { useForm } from 'react-hook-form';
import z from 'zod';
import { EntryScreen } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { TextInput } from '@/components/ui/text-input';
import { useLoginMutation } from '@/hooks/api/useLoginMutation';

const schema = z.object({
	username: z.string('Username é um campo obrigatório!'),
	password: z.string('Senha é um campo obrigatório!'),
});

export const Auth = () => {
	const { mutate, isPending } = useLoginMutation();
	const form = useForm({
		resolver: zodResolver(schema),
	});

	const onSubmit = async (data: z.infer<typeof schema>) => {
		mutate({ login: data.username, pin: data.password });
	};

	return (
		<EntryScreen
			title="Entrar no caixa"
			description="Use o usuário e a senha de operador."
		>
			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className="mt-6 flex flex-col gap-4"
				>
					<TextInput
						name="username"
						control={form.control}
						label="Usuário"
						autoFocus
						required
					/>
					<TextInput
						type="password"
						name="password"
						control={form.control}
						label="Senha"
						required
					/>

					<Button
						type="submit"
						size="lg"
						className="mt-2 w-full"
						disabled={isPending}
					>
						{isPending ? 'Entrando…' : 'Entrar'}
					</Button>
				</form>
			</Form>
		</EntryScreen>
	);
};
