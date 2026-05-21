import { useMutation, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { AuthService } from '@/api/auth-service';
import { useAuthStoreActions } from '@/store/auth-store';

export const useLoginMutation = () => {
	const queryClient = useQueryClient();
	const navigate = useNavigate();
	const actions = useAuthStoreActions();

	return useMutation({
		mutationFn: AuthService.login,

		onError: (e) => {
			console.error(e);
			if (axios.isAxiosError(e)) {
				return toast.error('Houve uma falha ao fazer login!', {
					description: e.response?.data?.message,
				});
			}

			toast.error('Houve uma falha ao fazer login!');
		},

		onSuccess: ({ data }) => {
			queryClient.clear();
			actions.setAuthToken(data.token);
			navigate('/dashboard/table');
		},
	});
};
