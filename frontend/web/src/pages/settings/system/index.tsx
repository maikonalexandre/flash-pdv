import { PlugZap, Server, SlidersHorizontal } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
	PageTabs,
	Section,
	SettingsGroup,
	SettingsPage,
} from '@/components/settings-page';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/workspace';
import { useSettingsStore } from '@/store/settings-store';

type SystemTab = 'general' | 'integrations';

export const System = () => {
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const tab: SystemTab =
		params.get('tab') === 'integrations' ? 'integrations' : 'general';
	const { serverURL, actions } = useSettingsStore();

	const handleChangeServer = () => {
		actions.resetServerURL();
		navigate('/');
	};

	return (
		<SettingsPage
			title="Sistema"
			description="Como o FlashPDV funciona neste computador e com quais serviços ele conversa."
			toolbar={
				<PageTabs
					label="Seções do sistema"
					value={tab}
					onChange={(next) => setParams({ tab: next }, { replace: true })}
					tabs={[
						{ value: 'general', label: 'Geral' },
						{ value: 'integrations', label: 'Integrações' },
					]}
				/>
			}
		>
			{tab === 'general' && (
				<div>
					<SettingsGroup
						title="Servidor"
						description="Endereço do servidor do FlashPDV que este caixa usa para mesas, pedidos e produtos."
					>
						<Section>
							<div className="flex items-center gap-4 px-5 py-4">
								<span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
									<Server size={18} />
								</span>
								<div className="min-w-0 flex-1">
									<p className="text-[13px] text-muted-foreground">
										Conectado a
									</p>
									<p className="truncate font-medium">
										{serverURL || 'Nenhum servidor configurado'}
									</p>
								</div>
								<Button variant="outline" onClick={handleChangeServer}>
									Trocar servidor
								</Button>
							</div>
						</Section>
					</SettingsGroup>

					<SettingsGroup
						title="Preferências"
						description="Como o caixa se comporta no dia a dia."
					>
						<Section>
							<EmptyState
								icon={SlidersHorizontal}
								title="Nenhuma preferência disponível ainda"
								description="Opções como mostrar o resumo do pedido antes de fechar a conta vão ficar aqui."
								className="py-12"
							/>
						</Section>
					</SettingsGroup>
				</div>
			)}

			{tab === 'integrations' && (
				<SettingsGroup
					title="Serviços conectados"
					description="Plataformas de delivery e outros serviços que mandam pedidos para o FlashPDV."
				>
					<Section>
						<EmptyState
							icon={PlugZap}
							title="Nenhuma integração disponível ainda"
							description="Quando houver integrações, você conecta cada serviço por aqui."
							className="py-12"
						/>
					</Section>
				</SettingsGroup>
			)}
		</SettingsPage>
	);
};
