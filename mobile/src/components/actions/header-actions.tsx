import Lucide from '@react-native-vector-icons/lucide';
import { useNavigation } from '@react-navigation/native';
import { TouchableOpacity } from 'react-native';

export const OrderDetailsAction = () => {
	const navigation = useNavigation();

	return (
		<TouchableOpacity
			className="p-1"
			onPress={() => navigation.navigate('OrderDetails')}
		>
			<Lucide name="file-text" size={18} />
		</TouchableOpacity>
	);
};
