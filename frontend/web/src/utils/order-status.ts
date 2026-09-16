import type { AdvanceableStatus } from '@/api/order-service';
import type { Order } from '@/_types/order';

export const ORDER_STATUS_STYLES: Record<
	string,
	{ label: string; dot: string; badge: string }
> = {
	ABERTO: {
		label: 'Aberto',
		dot: 'bg-zinc-400',
		badge: 'bg-zinc-100 text-zinc-600',
	},
	CONFIRMADO: {
		label: 'Confirmado',
		dot: 'bg-blue-400',
		badge: 'bg-blue-100 text-blue-700',
	},
	EM_PREPARO: {
		label: 'Em preparo',
		dot: 'bg-amber-400',
		badge: 'bg-amber-100 text-amber-700',
	},
	PRONTO: {
		label: 'Pronto',
		dot: 'bg-emerald-400',
		badge: 'bg-emerald-100 text-emerald-700',
	},
	SAIU_ENTREGA: {
		label: 'Saiu p/ entrega',
		dot: 'bg-orange-500',
		badge: 'bg-orange-100 text-orange-700',
	},
	FINALIZADO: {
		label: 'Finalizado',
		dot: 'bg-zinc-500',
		badge: 'bg-zinc-100 text-zinc-600',
	},
	CANCELADO: {
		label: 'Cancelado',
		dot: 'bg-red-500',
		badge: 'bg-red-100 text-red-700',
	},
};

const STATUS_SEQUENCE: Record<string, string[]> = {
	MESA: ['ABERTO', 'CONFIRMADO', 'EM_PREPARO', 'PRONTO'],
	COMANDA: ['ABERTO', 'CONFIRMADO', 'EM_PREPARO', 'PRONTO'],
	BALCAO: ['ABERTO', 'CONFIRMADO', 'EM_PREPARO', 'PRONTO'],
	DELIVERY: ['ABERTO', 'CONFIRMADO', 'EM_PREPARO', 'PRONTO', 'SAIU_ENTREGA'],
};

const STATUS_LABELS: Record<AdvanceableStatus, string> = {
	CONFIRMADO: 'Confirmar pedido',
	EM_PREPARO: 'Iniciar preparo',
	PRONTO: 'Marcar como pronto',
	SAIU_ENTREGA: 'Saiu para entrega',
};

export const getNextOrderStatus = (
	order: Order,
): { status: AdvanceableStatus; label: string } | null => {
	const sequence = STATUS_SEQUENCE[order.type] ?? [];
	const currentIndex = sequence.indexOf(order.status);

	if (currentIndex === -1 || currentIndex === sequence.length - 1) {
		return null;
	}

	const nextStatus = sequence[currentIndex + 1] as AdvanceableStatus;
	return { status: nextStatus, label: STATUS_LABELS[nextStatus] };
};
