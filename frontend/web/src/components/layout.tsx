import { QueryClientProvider } from '@tanstack/react-query';
import { Outlet } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { queryClient } from '@/config/react-query';
import { ConfirmationProvider } from '@/hooks/useConfirmation';
import { Header } from './window/header';

export function Layout() {
	return (
		<div className="flex flex-col h-screen bg-canvas overflow-hidden antialiased">
			<QueryClientProvider client={queryClient}>
				<ConfirmationProvider>
					<Toaster
						richColors
						theme="light"
						position="top-center"
						offset={{ top: 60 }}
					/>
					<Header />
					<Outlet />
				</ConfirmationProvider>
			</QueryClientProvider>
		</div>
	);
}
