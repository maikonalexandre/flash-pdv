export interface Product {
	id: string;
	name: string;
	price: number;
	category_ids: string[];
	modifiers: Modifier[];
	description: string;
}

export interface Modifier {
	id: string;
	name: string;
	options: Option[];
	min_selections: number;
	max_selections: number;
}

export interface Option {
	id: string;
	name: string;
	price: number;
}
