import { createHashRouter } from 'react-router-dom';
import { DashboardLayout } from '@/components/dashboard-layout';
import { Layout } from '@/components/layout';
import { Auth } from '@/pages/auth';
import { Command } from '@/pages/command';
import { Delivery } from '@/pages/delivery';
import { Home } from '@/pages/home';
import { Setup } from '@/pages/setup';
import { Table } from '@/pages/table';

const dashboard = [
	{ path: '/dashboard/table', element: <Table /> },
	{ path: '/dashboard/command', element: <Command /> },
	{ path: '/dashboard/delivery', element: <Delivery /> },
];

export const router = createHashRouter([
	{
		path: '/',
		element: <Layout />,
		children: [
			{ path: '/', element: <Setup /> },
			{ path: '/home', element: <Home /> },
			{ path: '/auth', element: <Auth /> },
			{
				path: '/dashboard',
				element: <DashboardLayout />,
				children: dashboard,
			},
		],
	},
]);
