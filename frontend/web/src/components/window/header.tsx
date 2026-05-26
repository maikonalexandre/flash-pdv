import { ChevronDown } from 'lucide-react';
import { FrameAction } from './actions';

export const Header = () => {
	return (
		<header className="bg-white pb-0.5">
			<div className="flex justify-between items-center px-2">
				<div className="flex items-center gap-6">
					<span className="pointer-events-none py-1 px-2 rounded-b-sm select-none font-extrabold bg-emerald-500 text-zinc-50">
						F
					</span>
					<div className="flex gap-2 items-center font-medium text-sm text-zinc-600">
						<div className="flex items-center gap-1.5">
							Configurações <ChevronDown size={16} />
						</div>
						{/* <div className="font-medium text-sm text-zinc-600">Tela</div> */}
					</div>
				</div>
				<div className="flex items-center gap-1.5">
					<FrameAction type="Min" className="text-zinc-600" />
					<FrameAction type="ToggleMax" className="text-zinc-600" />
					<FrameAction
						type="Close"
						className="text-zinc-50 bg-red-700 hover:bg-red-500 p-0.5"
					/>
				</div>
			</div>
		</header>
	);
};
