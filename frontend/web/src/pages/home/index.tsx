import { Button } from '@/components/ui/button';

export const Home = () => {
	return (
		<div className="flex h-full">
			<div className="flex w-1/2 justify-center items-center bg-lime-200 shadow-lg my-8 rounded-r-lg">
				<div className="flex items-center">
					<span className="text-5xl font-medium text-zinc-700">Flash</span>
					<span className="text-5xl font-semibold text-zinc-800">PDV</span>
				</div>
			</div>
			<div className="flex flex-1  justify-center items-center">
				<div className="flex flex-col gap-0.5">
					<Button type="button" variant="outline" size="sm">
						Caixa
					</Button>
					<Button type="button" variant="outline" size="sm">
						Monitor de pedidos
					</Button>
				</div>
			</div>
		</div>
	);
};
