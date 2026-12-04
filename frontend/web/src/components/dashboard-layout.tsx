import { useEffect } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { DASHBOARD_MENU } from './window/header';

export const DashboardLayout = () => {
	const navigate = useNavigate();

	// F1–F4 switch between service modes, like the function keys of a register.
	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			const item = DASHBOARD_MENU.find((m) => m.shortcut === event.key);
			if (!item) return;
			event.preventDefault();
			navigate(item.path, { viewTransition: true });
		};

		window.addEventListener('keydown', onKeyDown);
		return () => window.removeEventListener('keydown', onKeyDown);
	}, [navigate]);

	return (
		<div className="flex-1 min-h-0">
			<Outlet />
		</div>
	);
};
