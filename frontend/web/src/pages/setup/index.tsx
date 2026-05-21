import { zodResolver } from '@hookform/resolvers/zod';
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
		<div className="px-8 py-6">
			<h1 className="text-zinc-900 text-2xl font-medium">👋 Bem vindo</h1>
			<h2 className="font-sm text-zinc-600">
				Antes de começar, preencha as configurações iniciais abaixo. Essas
				informações serão usadas para configurar corretamente o sistema e
				garantir a melhor experiência de uso. Não se preocupe esse processo será
				executado apenas pela primeira vez!
			</h2>

			<div className="p-2" />

			<Form {...form}>
				<form onSubmit={form.handleSubmit(onSubmit)}>
					<TextInput
						control={form.control}
						name="serverUrl"
						required
						label="URL do servidor"
					/>

					<Button
						type="submit"
						variant="default"
						className="mt-4 p-2 rounded bg-emerald-400 min-w-60"
					>
						Confirmar
					</Button>
				</form>
			</Form>
		</div>
	);
};
