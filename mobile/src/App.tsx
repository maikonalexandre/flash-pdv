import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SWRConfig } from 'swr';
import { RootStack } from './navigation/routes';

import 'react-native-url-polyfill/auto';
import './global.css';
import { ConfirmationProvider } from './hooks/useConfirmation';

function App() {
	const isDarkMode = useColorScheme() === 'dark';

	return (
		<SafeAreaProvider style={{ backgroundColor: '#f1f1f1' }}>
			<StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
			<SWRConfig>
				<ConfirmationProvider>
					<RootStack />
				</ConfirmationProvider>
			</SWRConfig>
		</SafeAreaProvider>
	);
}

export default App;
