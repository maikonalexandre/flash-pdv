import { zodResolver } from '@hookform/resolvers/zod';

import { useLayoutEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { EntryScreen } from '@/components/brand';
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
		<EntryScreen
			title="Conectar ao servidor"
			description="Informe o endereço do servidor do FlashPDV. Isso só é pedido na primeira vez."
		>
			<Form {...form}>
				<form
					onSubmit={form.handleSubmit(onSubmit)}
					className="mt-6 flex flex-col gap-4"
				>
					<TextInput
						control={form.control}
						name="serverUrl"
						required
						autoFocus
						label="Endereço do servidor"
						placeholder="http://192.168.0.10:8080"
					/>

					<Button type="submit" size="lg" className="mt-2 w-full">
						Conectar
					</Button>
				</form>
			</Form>
		</EntryScreen>
	);
};
