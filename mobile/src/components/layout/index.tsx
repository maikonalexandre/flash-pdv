import { View } from 'react-native';

export const PageLayout = ({ children }: { children: React.ReactNode }) => {
	return <View className="flex-1 p-4">{children}</View>;
};

export const WithLayout = (Component: React.ComponentType) => (props: any) => {
	return (
		<PageLayout>
			<Component {...props} />
		</PageLayout>
	);
};
