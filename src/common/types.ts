interface Ink {
	name: string;
	color: string;
	shortName: string;
}

interface Device {
	id: string;
	name: string;
	inks?: Ink[]; //on garde la possibilité d'avoir des devices sans inks pour l'instant (dev)
}

export type { Device, Ink };
