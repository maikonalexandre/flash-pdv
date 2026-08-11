import { HeaderActionsContainer } from './container';
import { OrderDetailsAction } from './header-actions';
import { PrintAction } from './printer';
import { SettingsAction } from './settings';

export const HeaderActions = {
	Root: HeaderActionsContainer,
	Settings: SettingsAction,
	OrderDetails: OrderDetailsAction,
	Print: PrintAction,
};

type BuildHeaderProps = Exclude<keyof typeof HeaderActions, 'Root'>;

export const HeaderBuilder =
	(components?: BuildHeaderProps[]) => (props: any) => {
		return (
			<HeaderActions.Root>
				{components?.map((e, _i) => {
					const Component = HeaderActions[e];
					return <Component {...props} key={e} />;
				})}
				<HeaderActions.Settings />
			</HeaderActions.Root>
		);
	};
