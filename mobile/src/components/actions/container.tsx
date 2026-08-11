import type { ReactNode } from 'react';
import { View } from 'react-native';

export const HeaderActionsContainer = ({
	children,
}: {
	children: ReactNode;
}) => {
	return <View className="flex-row gap-2 items-center">{children}</View>;
};
