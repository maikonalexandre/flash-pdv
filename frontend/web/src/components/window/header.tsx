import {
	BarChart3,
	ClipboardList,
	LogOut,
	Package,
	Server,
	Settings,
	SlidersHorizontal,
	Store,
	Truck,
	UtensilsCrossed,
} from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { useAuthStoreActions } from '@/store/auth-store';
import { useSettingsStoreActions } from '@/store/settings-store';
import { Brand } from '../brand';
import { FrameAction } from './actions';

export const DASHBOARD_MENU = [
	{
		title: 'Mesas',
		path: '/dashboard/table',
		icon: UtensilsCrossed,
		shortcut: 'F1',
	},
	{
		title: 'Comandas',
		path: '/dashboard/command',
		icon: ClipboardList,
		shortcut: 'F2',
	},
	{
		title: 'Entrega',
		path: '/dashboard/delivery',
		icon: Truck,
		shortcut: 'F3',
	},
	{ title: 'Balcão', path: '/dashboard/ticket', icon: Store, shortcut: 'F4' },
];

export const SETTINGS_MENU = [
	{ title: 'Estatísticas', path: '/dashboard/statistics', icon: BarChart3 },
	{ title: 'Inventário', path: '/dashboard/inventory', icon: Package },
	{ title: 'Sistema', path: '/dashboard/system', icon: SlidersHorizontal },
];

export const Header = () => {
	const navigate = useNavigate();
	const location = useLocation();
	const authActions = useAuthStoreActions();
	const settingsActions = useSettingsStoreActions();

	const inDashboard = location.pathname.startsWith('/dashboard');
	const inSettings = SETTINGS_MENU.some((item) =>
		location.pathname.startsWith(item.path),
	);

	const handleChangeServer = () => {
		settingsActions.resetServerURL();
		navigate('/');
	};

	const handleLogout = () => {
		authActions.logout();
		navigate('/auth');
	};

	return (
		<header className="window-drag relative flex h-12 shrink-0 items-stretch border-b border-line bg-white text-ink">
			<Brand tone="dark" className="pl-3 pr-2" />

			{inDashboard && (
				<nav
					aria-label="Modo de atendimento"
					className="window-no-drag ml-4 flex items-end gap-1"
				>
					{DASHBOARD_MENU.map((item) => {
						const isActive = location.pathname.startsWith(item.path);
						return (
							<Link
								key={item.path}
								to={item.path}
								viewTransition
								aria-current={isActive ? 'page' : undefined}
								className={cn(
									'group relative -mb-px flex h-10 items-center gap-2 rounded-t-lg border border-b-0 px-4 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset',
									isActive
										? 'border-line bg-canvas text-ink'
										: 'border-transparent text-muted-foreground hover:bg-muted hover:text-ink',
								)}
							>
								<item.icon
									size={16}
									className={isActive ? 'text-primary' : undefined}
								/>
								{item.title}
								<kbd
									className={cn(
										'font-sans text-[10px] font-medium',
										isActive
											? 'text-muted-foreground'
											: 'text-muted-foreground/60',
									)}
								>
									{item.shortcut}
								</kbd>
							</Link>
						);
					})}
				</nav>
			)}

			<div className="flex-1" />

			<div className="window-no-drag flex items-stretch">
				<DropdownMenu>
					<DropdownMenuTrigger
						aria-label="Configurações"
						className={cn(
							'flex w-11 items-center justify-center text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-ink focus-visible:bg-accent data-[state=open]:bg-accent data-[state=open]:text-ink',
							inSettings && 'bg-accent text-primary',
						)}
					>
						<Settings size={17} />
					</DropdownMenuTrigger>
					<DropdownMenuContent align="end">
						{SETTINGS_MENU.map((item) => (
							<DropdownMenuItem
								key={item.path}
								onSelect={() => navigate(item.path, { viewTransition: true })}
							>
								<item.icon />
								{item.title}
							</DropdownMenuItem>
						))}
						<DropdownMenuSeparator />
						<DropdownMenuItem onSelect={handleChangeServer}>
							<Server />
							Trocar servidor
						</DropdownMenuItem>
						<DropdownMenuSeparator />
						<DropdownMenuItem variant="destructive" onSelect={handleLogout}>
							<LogOut />
							Sair
						</DropdownMenuItem>
					</DropdownMenuContent>
				</DropdownMenu>

				<span className="mx-1 my-3.5 w-px bg-line" aria-hidden="true" />

				<FrameAction type="Min" />
				<FrameAction type="ToggleMax" />
				<FrameAction type="Close" />
			</div>
		</header>
	);
};
