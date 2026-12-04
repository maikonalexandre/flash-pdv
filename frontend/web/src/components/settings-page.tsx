import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Full-width page used by the screens reached from the settings menu. */
export const SettingsPage = ({
	title,
	description,
	actions,
	toolbar,
	children,
}: {
	title: string;
	description: string;
	actions?: ReactNode;
	/** Tabs or filters, right under the title. */
	toolbar?: ReactNode;
	children: ReactNode;
}) => (
	<div className="scroll-thin h-full overflow-y-auto">
		<div className="mx-auto max-w-[1180px] px-6 pt-6 pb-12 xl:px-8 2xl:max-w-[1560px] 2xl:pt-8">
			<header className="flex items-end justify-between gap-6">
				<div className="min-w-0">
					<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
					<p className="mt-1 text-sm text-muted-foreground">{description}</p>
				</div>
				{actions && (
					<div className="flex shrink-0 items-center gap-2">{actions}</div>
				)}
			</header>
			{toolbar && <div className="mt-5">{toolbar}</div>}
			<div className="mt-6">{children}</div>
		</div>
	</div>
);

export type TabItem<T extends string> = {
	value: T;
	label: string;
	count?: number;
};

export const PageTabs = <T extends string>({
	tabs,
	value,
	onChange,
	label,
}: {
	tabs: TabItem<T>[];
	value: T;
	onChange: (value: T) => void;
	label: string;
}) => (
	<div
		role="tablist"
		aria-label={label}
		className="flex gap-6 border-b border-line"
	>
		{tabs.map((tab) => {
			const active = tab.value === value;
			return (
				<button
					key={tab.value}
					type="button"
					role="tab"
					aria-selected={active}
					onClick={() => onChange(tab.value)}
					className={cn(
						'relative -mb-px flex h-10 items-center gap-2 border-b-2 text-sm font-medium outline-none transition-colors focus-visible:text-ink',
						active
							? 'border-primary text-ink'
							: 'border-transparent text-muted-foreground hover:text-ink',
					)}
				>
					{tab.label}
					{tab.count !== undefined && (
						<span
							className={cn(
								'tabular rounded-md px-1.5 py-0.5 text-xs',
								active
									? 'bg-primary/10 text-primary'
									: 'bg-secondary text-muted-foreground',
							)}
						>
							{tab.count}
						</span>
					)}
				</button>
			);
		})}
	</div>
);

/** White bordered block grouping one topic of a settings page. */
export const Section = ({
	title,
	description,
	actions,
	children,
	className,
}: {
	title?: string;
	description?: string;
	actions?: ReactNode;
	children: ReactNode;
	className?: string;
}) => (
	<section className={cn('rounded-xl border border-line bg-white', className)}>
		{(title || actions) && (
			<header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
				<div className="min-w-0">
					{title && <h2 className="font-semibold">{title}</h2>}
					{description && (
						<p className="mt-0.5 text-[13px] text-muted-foreground">
							{description}
						</p>
					)}
				</div>
				{actions}
			</header>
		)}
		{children}
	</section>
);

/**
 * One topic of a settings page: name and explanation on the left, the
 * controls on the right. Stacks of these read like a form at any width.
 */
export const SettingsGroup = ({
	title,
	description,
	children,
}: {
	title: string;
	description: string;
	children: ReactNode;
}) => (
	<div className="grid grid-cols-[240px_1fr] gap-8 border-b border-line py-6 first:pt-0 last:border-b-0 2xl:grid-cols-[320px_1fr] 2xl:gap-12">
		<div>
			<h2 className="font-semibold">{title}</h2>
			<p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
				{description}
			</p>
		</div>
		<div className="min-w-0">{children}</div>
	</div>
);
