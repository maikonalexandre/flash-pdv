import type { StaticParamList } from '@react-navigation/native';
import type { Stack } from './routes';

type RootStackParamList = StaticParamList<typeof Stack>;

declare global {
	namespace ReactNavigation {
		interface RootParamList extends RootStackParamList {}
	}
}
