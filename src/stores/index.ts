import { defineStore } from "pinia";
import { createDevice, deleteDevice, editDevice, getAllDevices } from "@src/mocks";
import type { Device, NewDevice } from "@src/common/types";

/**
 * Fonction utilitaire pure.
 *
 * Responsabilité unique :
 * - casser la référence partagée entre le mock (DEVICES_API)
 *   et le state du store.
 *
 * Pourquoi ?
 * Le mock retourne le tableau DEVICES_API par référence.
 * Si on l’assigne directement au store, les deux pointent
 * vers le même tableau → effets de bord et absence de
 * re-render réactif.
 *
 * On clone donc :
 * - le tableau
 * - chaque device
 * - le tableau d’inks
 */
function cloneDevices(devices: Device[]): Device[] {
	return devices.map((d) => ({
		...d,
		inks: d.inks ? [...d.inks] : undefined,
	}));
}

/**
 * Shape du state du store.
 *
 * On utilise un tableau (pas un Record) car :
 * - les tests fournis attendent un tableau
 * - plus simple à manipuler côté UI
 */
interface DevicesStoreState {
	devicesByIds: Device[];
}

export const useDevicesStore = defineStore("devices", {
	/**
	 * State initial.
	 * Toujours un tableau vide.
	 * Pas de null → simplifie la gestion côté composants.
	 */
	state: (): DevicesStoreState => ({
		devicesByIds: [],
	}),

	getters: {
		/**
		 * Getter simple exposant les devices.
		 * Permet d’encapsuler devicesByIds si on veut
		 * changer l’implémentation plus tard.
		 */
		devices(state): Device[] {
			return state.devicesByIds;
		},
	},

	actions: {
		/**
		 * Recharge tous les devices depuis le mock.
		 *
		 * Pattern choisi :
		 * - Le mock est la source de vérité.
		 * - Le store est un miroir réactif.
		 *
		 * On clone les données pour éviter
		 * les références partagées.
		 */
		async refreshDevices(): Promise<void> {
			const devices = await getAllDevices();
			this.devicesByIds = cloneDevices(devices);
		},

		/**
		 * Création d’un device.
		 *
		 * On délègue la création au mock (backend simulé),
		 * puis on refresh pour :
		 * - récupérer l’id généré
		 * - rester synchronisé avec la source de vérité
		 */
		async addDevice(deviceConf: NewDevice): Promise<void> {
			await createDevice(deviceConf);
			await this.refreshDevices();
		},

		/**
		 * Modification d’un device existant.
		 *
		 * Même stratégie :
		 * - backend d’abord
		 * - refresh ensuite
		 *
		 * Cela évite toute divergence entre
		 * le state local et le mock.
		 */
		async modifyDevice(deviceConf: Device): Promise<void> {
			await editDevice(deviceConf);
			await this.refreshDevices();
		},

		/**
		 * Suppression de plusieurs devices.
		 *
		 * On supprime côté backend.
		 * Si une suppression échoue → on stoppe.
		 * Sinon → refresh complet.
		 *
		 * Promise.allSettled permet :
		 * - d’attendre toutes les requêtes
		 * - de vérifier si au moins une a échoué
		 */
		async removeDevices(ids: string[]): Promise<void> {
			const results = await Promise.allSettled(
				ids.map((id) => deleteDevice(id))
			);

			if (results.some((r) => r.status === "rejected")) {
				throw new Error("Failed to delete devices.");
			}

			await this.refreshDevices();
		},
	},
});
