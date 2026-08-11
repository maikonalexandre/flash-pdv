import Lucide from '@react-native-vector-icons/lucide';
import { useNavigation } from '@react-navigation/native';
import { TouchableOpacity } from 'react-native';

export const SettingsAction = () => {
	const navigation = useNavigation();

	return (
		<TouchableOpacity
			className="p-1"
			onPress={() => navigation.navigate('Settings')}
		>
			<Lucide name="settings" size={18} />
		</TouchableOpacity>
	);
};
