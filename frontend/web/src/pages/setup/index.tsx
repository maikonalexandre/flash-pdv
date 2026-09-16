import { zodResolver } from '@hookform/resolvers/zod';
import { ServerCog } from 'lucide-react';
import { useLayoutEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { TextInput } from '@/components/ui/text-input';
import { useSettingsStore } from '@/store/settings-store';

const schema = z.object({
	serverUrl: z.string({ message: 'URL é um campo obrigatório!' }),
});

export const Setup = () => {
	const form = useForm({ resolver: zodResolver(schema) });
	const { actions, serverURL } = useSettingsStore();
	const navigate = useNavigate();

	const onSubmit = (data: z.infer<typeof schema>) => {
		actions.setServerURL(data.serverUrl);
		navigate('/auth');
	};

	useLayoutEffect(() => {
		if (serverURL) navigate('/auth');
	}, [navigate, serverURL]);

	return (
		<div className="flex flex-1 items-center justify-center bg-neutral-50 p-4">
			<div className="w-full max-w-md rounded-xl border border-zinc-100 bg-white p-8 shadow-lg">
				<div className="flex flex-col items-center text-center">
					<div className="flex size-12 items-center justify-center rounded-full bg-emerald-100">
						<ServerCog size={22} className="text-emerald-600" />
					</div>
					<h1 className="mt-4 text-xl font-semibold text-zinc-900">
						Bem-vindo ao FlashPDV
					</h1>
					<p className="mt-2 text-sm text-zinc-500">
						Antes de começar, informe o endereço do servidor. Esse processo é
						executado apenas na primeira vez.
					</p>
				</div>

				<Form {...form}>
					<form
						onSubmit={form.handleSubmit(onSubmit)}
						className="mt-6 flex flex-col gap-4"
					>
						<TextInput
							control={form.control}
							name="serverUrl"
							required
							label="URL do servidor"
						/>

						<Button type="submit" className="mt-2 w-full">
							Continuar
						</Button>
					</form>
				</Form>
			</div>
		</div>
	);
};
