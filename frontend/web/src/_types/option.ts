/** Category used only to organise options (Bordas, Adicionais, Molhos). */
export interface OptionCategory {
	id: string;
	name: string;
	description: string;
}

/** A product group the option appears in. */
export interface OptionUsage {
	group_id: string;
	group_name: string;
	product_id: string;
	product_name: string;
}

/** Option registered once and reused by the groups of many products. */
export interface CatalogOption {
	id: string;
	name: string;
	/** Cents. Zero means free. */
	price: number;
	category_id: string;
	category_name: string;
	usage: OptionUsage[];
}
