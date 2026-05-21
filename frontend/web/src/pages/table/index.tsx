export const Table = () => {
	const tables = Array.from({ length: 1200 }, (_e, i) => ({
		tableNumber: i,
		status: ((i * 3) % 2) * 2 === 0 ? 'pronto' : 'aberto',
	}));

	return (
		<div className="h-full">
			<div className="max-w-1/2 p-4">
				<div className="max-h-230 flex flex-wrap overflow-scroll">
					{tables.map((e) => {
						return (
							<div key={e.tableNumber} className="p-4">
								<div className="h-24 w-24 py-2 px-4 bg-zinc-100 rounded-lg">
									<div>{e.tableNumber}</div>
								</div>
							</div>
						);
					})}
				</div>
			</div>
			<div className="max-w-1/2 p-4">div2</div>
		</div>
	);
};
