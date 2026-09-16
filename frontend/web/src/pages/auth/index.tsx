import { zodResolver } from '@hookform/resolvers/zod';
import { LockKeyhole } from 'lucide-react';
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
		<div className="flex flex-1 items-center justify-center bg-neutral-50 p-4">
			<div className="w-full max-w-sm rounded-xl border border-zinc-100 bg-white p-8 shadow-lg">
				<div className="flex flex-col items-center text-center">
					<div className="flex size-12 items-center justify-center rounded-full bg-emerald-100">
						<LockKeyhole size={22} className="text-emerald-600" />
					</div>
					<h1 className="mt-4 text-xl font-semibold text-zinc-900">
						FlashPDV
					</h1>
					<p className="mt-1 text-sm text-zinc-500">
						Faça login para ter acesso ao sistema
					</p>
				</div>

				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="mt-6 flex flex-col gap-4"
					>
						<TextInput
							name="username"
							control={form.control}
							label="Usuário"
							required
						/>
						<TextInput
							type="password"
							name="password"
							control={form.control}
							label="Senha"
							required
						/>

						<Button type="submit" className="mt-2 w-full">
							Entrar
						</Button>
					</form>
				</Form>
			</div>
		</div>
	);
};
