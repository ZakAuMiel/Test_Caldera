import { defineStore } from "pinia";

import { createDevice, deleteDevice, editDevice, getAllDevices } from "@src/mocks";
import type { Device } from "@src/common/types";

interface DevicesStoreState {
	devicesByIds: Record<string, Device>;
}

export const useDevicesStore = defineStore("devices", {
	state: (): DevicesStoreState => ({
		// pas de null : plus simple à gérer (pas de check null à faire partout) + plus réactif (pas de problème de référence)
		devicesByIds: {},
	}),
	getters: {
		devices(): Device[] {
			return Object.values(this.devicesByIds);
		},
	},
	actions: {
		async refreshDevices(): Promise<void> {
			const devices = await getAllDevices();

			this.devicesByIds = devices.reduce((acc: Record<string, Device>, device: Device) => {
				acc[device.id] = device;
				return acc;
			}, {});
		},

		async addDevice(deviceConf: Device): Promise<void> {
			const id = await createDevice(deviceConf);

			this.devicesByIds = {
				...this.devicesByIds,
				[id]: deviceConf,
			};
		},

		async modifyDevice(deviceConf: Device): Promise<void> {
			const current = this.devicesByIds[deviceConf.id];
			if (!current) return;

			await editDevice(deviceConf);

			this.devicesByIds[deviceConf.id] = {
				...current,
				...deviceConf,
			};
		},

		// méthode Pinia (pas arrow) => `this` = store
		async removeDevices(ids: string[]): Promise<void> {
			const results = await Promise.allSettled(ids.map((id) => deleteDevice(id)));

			if (results.some((result) => result.status === "rejected")) {
				throw new Error("Failed to delete devices.");
			}

			//  évite `delete this...` dans une boucle => plus clean + plus réactif + pas de warning TS
			const updatedDevicesByIds = { ...this.devicesByIds };
			for (const id of ids) {
				delete updatedDevicesByIds[id];
			}
			this.devicesByIds = updatedDevicesByIds;
		},
	},
});
