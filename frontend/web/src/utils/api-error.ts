import axios from 'axios';

/**
 * Turns a failed request into a message an operator can act on.
 * 403 means the logged-in operator is not an admin.
 */
export const getApiErrorMessage = (error: unknown): string | undefined => {
	if (!axios.isAxiosError(error)) return undefined;
	if (error.response?.status === 403) {
		return 'Só um operador administrador pode fazer isso.';
	}
	return error.response?.data?.message;
};
