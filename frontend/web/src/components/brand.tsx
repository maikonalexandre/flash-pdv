import { cn } from '@/lib/utils';

/** Bolt mark + wordmark. `tone` follows the surface it sits on. */
export const Brand = ({
	size = 'sm',
	tone = 'light',
	className,
}: {
	size?: 'sm' | 'lg';
	tone?: 'light' | 'dark';
	className?: string;
}) => (
	<span
		className={cn(
			'pointer-events-none flex select-none items-center',
			size === 'lg' ? 'gap-3' : 'gap-2',
			className,
		)}
	>
		<span
			className={cn(
				'flex items-center justify-center bg-primary',
				size === 'lg' ? 'size-11 rounded-xl' : 'size-6 rounded-md',
			)}
		>
			<svg
				viewBox="0 0 16 16"
				className={cn('text-white', size === 'lg' ? 'size-6' : 'size-3.5')}
				aria-hidden="true"
			>
				<path d="M9.5 1 3 9h4.5L6.5 15 13 7H8.5L9.5 1Z" fill="currentColor" />
			</svg>
		</span>
		<span
			className={cn(
				'font-bold tracking-tight',
				size === 'lg' ? 'figure text-[28px]' : 'text-[15px]',
				tone === 'light' ? 'text-white' : 'text-ink',
			)}
		>
			Flash
			<span
				className={cn(
					'font-normal',
					tone === 'light' ? 'text-white/60' : 'text-muted-foreground',
				)}
			>
				PDV
			</span>
		</span>
	</span>
);

/** Centered column for the pre-login screens (server setup, sign in). */
export const EntryScreen = ({
	title,
	description,
	children,
}: {
	title: string;
	description: string;
	children: React.ReactNode;
}) => (
	<div className="flex flex-1 flex-col items-center justify-center overflow-y-auto p-6">
		<div className="w-full max-w-[380px]">
			<Brand size="lg" tone="dark" className="justify-center" />
			<div className="mt-8 rounded-2xl bg-white p-7 shadow-[0_1px_2px_rgb(24_34_30/0.06),0_16px_40px_-16px_rgb(24_34_30/0.22)]">
				<h1 className="text-xl font-semibold tracking-tight">{title}</h1>
				<p className="mt-1 text-sm text-muted-foreground">{description}</p>
				{children}
			</div>
		</div>
	</div>
);
