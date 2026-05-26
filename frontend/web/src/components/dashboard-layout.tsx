import { Link, Outlet, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

const MENU = [
	{ title: 'Mesa', path: '/dashboard/table' },
	{ title: 'Comanda', path: '/dashboard/command' },
	{ title: 'Entrega', path: '/dashboard/delivery' },
	{ title: 'Balcão', path: '/dashboard/ticket' },
];

export const DashboardLayout = () => {
	const location = useLocation();
	console.log('Pathname', location.pathname);

	return (
		<div className="h-full">
			<div className="flex">
				{MENU.map((e) => {
					return (
						<div className="w-1/4" key={e.path}>
							<Link
								className="font-medium text-zinc-600"
								to={e.path}
								viewTransition
							>
								<div
									className={cn(
										'px-3 py-2 border-b-2 text-center cursor-pointer',
										location.pathname.includes(e.path) &&
											'bg-amber-50 border-b-orange-300',
									)}
								>
									{e.title}
								</div>
							</Link>
						</div>
					);
				})}
			</div>
			<Outlet />
		</div>
	);
};
