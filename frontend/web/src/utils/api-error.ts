import axios from 'axios';

/**
 * Backend errors come in English in `error`. These are the ones an operator
 * can act on; unknown errors get no description rather than English text.
 * Matched by prefix: some carry details after a colon (the group name).
 */
const KNOWN_ERRORS: [prefix: string, message: string][] = [
	[
		'option category has options',
		'A categoria ainda tem opções. Mova ou exclua as opções antes.',
	],
	[
		'option category already exists',
		'Já existe uma categoria de opções com esse nome.',
	],
	[
		'option category not found',
		'A categoria de opções não existe mais. Atualize a tela.',
	],
	[
		'option already exists in this category',
		'Já existe uma opção com esse nome nessa categoria.',
	],
	[
		'option is used by product modifiers groups',
		'A opção está em grupos de produtos. Tire dos produtos antes de excluir.',
	],
	['option not found', 'A opção não existe mais. Atualize a tela.'],
	[
		'an option can appear in only one group of the product',
		'Uma opção só pode estar em um grupo do produto.',
	],
	[
		'modifiers group not found',
		'Um dos grupos escolhidos não existe mais. Atualize a tela.',
	],
	['category already exists', 'Já existe uma categoria com esse nome.'],
	['category not found', 'A categoria não existe mais. Atualize a tela.'],
	['product not found', 'O produto não existe mais. Atualize a tela.'],
	['table already exists', 'Essa mesa já está cadastrada.'],
	['table has an active order', 'A mesa tem um pedido aberto.'],
	['command already exists', 'Essa comanda já está cadastrada.'],
	['command has an active order', 'A comanda tem um pedido aberto.'],
];

/**
 * Turns a failed request into a message an operator can act on.
 * 403 means the logged-in operator is not an admin.
 */
export const getApiErrorMessage = (error: unknown): string | undefined => {
	if (!axios.isAxiosError(error)) return undefined;
	if (error.response?.status === 403) {
		return 'Só um operador administrador pode fazer isso.';
	}
	const data = error.response?.data;
	const raw: unknown = data?.error;
	if (typeof raw === 'string') {
		const known = KNOWN_ERRORS.find(([prefix]) => raw.startsWith(prefix));
		if (known) return known[1];
	}
	return data?.message;
};
