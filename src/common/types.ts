/**
 * Représente une encre sélectionnable dans un device.
 *
 * - name : nom métier (utilisé pour la validation backend)
 * - color : valeur CSS utilisée pour l'affichage UI
 * - shortName : abréviation affichée dans le slot (C, M, Y, K, etc.)
 *
 * Important :
 * La validation backend se base sur `name`,
 * donc les valeurs doivent rester cohérentes
 * avec celles attendues par checkDeviceValidity.
 */
interface Ink {
	name: string;
	color: string;
	shortName: string;
}

/**
 * Représente un device configuré.
 *
 * - id : identifiant unique généré côté backend (mock)
 * - name : nom du device (requis par la validation backend)
 * - inks : tableau d'encres (longueur attendue : 9 côté backend)
 *
 * inks est optionnel pour l'instant afin de :
 * - faciliter le développement progressif
 * - permettre des devices initialisés sans configuration complète
 *
 * À terme, lorsque l'Ink Selector sera totalement stabilisé,
 * on pourra retirer le "?" pour imposer un contrat plus strict.
 */
interface Device {
	id: string;
	name: string;
	inks?: Ink[];
}

/**
 * Représente le payload de création d'un device.
 *
 * On retire volontairement "id" car :
 * - L'identifiant est généré côté backend (mock)
 * - Le front ne doit jamais définir l'id manuellement
 *
 * Cela permet :
 * - d'éviter les doublons ou id vides ("")
 * - de clarifier la séparation des responsabilités
 */
type NewDevice = Omit<Device, "id">;

export type { Device, Ink, NewDevice };
