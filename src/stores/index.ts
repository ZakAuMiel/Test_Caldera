import { defineStore } from "pinia";

import { createDevice, deleteDevice, editDevice, getAllDevices } from "@src/mocks";
import type { Device } from "@src/common/types";

interface DevicesStoreState {
	devicesByIds: Device[];
}

export const useDevicesStore = defineStore("devices", {
	state: (): DevicesStoreState => ({
		// pas de null : plus simple à gérer (pas de check null à faire partout) + plus réactif (pas de problème de référence)
		devicesByIds: [],
	}),
	getters: {
		devices(): Device[] {
			return this.devicesByIds;
		},
	},
	actions: {
		async refreshDevices(): Promise<void> {
			const devices = await getAllDevices();
			this.devicesByIds = devices;
		},

		async addDevice(deviceConf: Device): Promise<void> {
			const id = await createDevice(deviceConf);

			this.devicesByIds.push({
				id,
				...deviceConf,
			});
		},

		async modifyDevice(deviceConf: Device): Promise<void> {
			const deviceIndex = this.devicesByIds.findIndex((device) => device.id === deviceConf.id);
			
			if (deviceIndex === -1) {
				throw new Error("Device to modify doesn't exist.");
			}

			await editDevice(deviceConf);

			this.devicesByIds[deviceIndex] = {
				...this.devicesByIds[deviceIndex],
				...deviceConf,
			};
		},

		// méthode Pinia (pas arrow) => `this` = store
		async removeDevices(ids: string[]): Promise<void> {
			const results = await Promise.allSettled(ids.map((id) => deleteDevice(id)));

			if (results.some((result) => result.status === "rejected")) {
				throw new Error("Failed to delete devices.");
			}
			
			this.devicesByIds = this.devicesByIds.filter((device) => !ids.includes(device.id));
		},
	},
});
