import { ChevronDown, LogOut, Server } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStoreActions } from '@/store/auth-store';
import { useSettingsStoreActions } from '@/store/settings-store';
import { FrameAction } from './actions';

export const Header = () => {
	const navigate = useNavigate();
	const authActions = useAuthStoreActions();
	const settingsActions = useSettingsStoreActions();

	const handleChangeServer = () => {
		settingsActions.resetServerURL();
		navigate('/');
	};

	const handleLogout = () => {
		authActions.logout();
		navigate('/auth');
	};

	return (
		<header className="bg-white pb-0.5">
			<div className="flex justify-between items-center px-2">
				<div className="flex items-center gap-6">
					<span className="pointer-events-none py-1 px-2 rounded-b-sm select-none font-extrabold bg-emerald-500 text-zinc-50">
						F
					</span>
					<DropdownMenu>
						<DropdownMenuTrigger className="flex items-center gap-1.5 font-medium text-sm text-zinc-600 outline-none hover:text-zinc-900">
							Configurações <ChevronDown size={16} />
						</DropdownMenuTrigger>
						<DropdownMenuContent align="start">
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
				</div>
				<div className="flex items-center gap-1.5">
					<FrameAction type="Min" className="text-zinc-600" />
					<FrameAction type="ToggleMax" className="text-zinc-600" />
					<FrameAction
						type="Close"
						className="text-zinc-50 bg-red-700 hover:bg-red-500 p-0.5"
					/>
				</div>
			</div>
		</header>
	);
};
