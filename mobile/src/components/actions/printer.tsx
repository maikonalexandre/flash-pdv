import Lucide from '@react-native-vector-icons/lucide';
import { TouchableOpacity } from 'react-native';

export const PrintAction = () => {
	return (
		<TouchableOpacity
			className="p-1"
			onPress={() => console.log('SHOULD PRINT')}
		>
			<Lucide name="printer" size={18} />
		</TouchableOpacity>
	);
};
