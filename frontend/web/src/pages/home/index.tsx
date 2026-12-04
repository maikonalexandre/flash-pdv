import { Brand } from '@/components/brand';
import { Button } from '@/components/ui/button';

export const Home = () => {
	return (
		<div className="flex h-full">
			<div className="flex w-1/2 items-center justify-center border-r border-line bg-white">
				<Brand size="lg" tone="dark" />
			</div>
			<div className="flex flex-1 items-center justify-center">
				<div className="flex w-56 flex-col gap-2">
					<Button type="button" variant="outline" size="lg">
						Caixa
					</Button>
					<Button type="button" variant="outline" size="lg">
						Monitor de pedidos
					</Button>
				</div>
			</div>
		</div>
	);
};
