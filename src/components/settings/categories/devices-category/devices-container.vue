<template>
	<div class="d-flex h-100">
		<devices-list
			v-model:checked-devices-ids="checkedDevicesIds"
			:selected-device-id="selectedDeviceId"
			@add-device="onAddDevice"
			@delete-devices="onDeleteDevices"
			@update:selected-device-id="onEditDevice"
		/>

		<device-editor
			v-if="isDeviceConfOpen"
			:device="selectedDevice"
			@cancel="onCancelDeviceConf"
			@confirm="onConfirmDeviceConf"
		/>
	</div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";

import { useDevicesStore } from "@src/stores";

import DeviceEditor from "./devices-editor.vue";
import DevicesList from "./devices-list.vue";
import type { Device } from "@src/common/types";

// #region Composables
const devicesStore = useDevicesStore();
// #endregion

// #region Data
const isDeviceConfOpen = ref<boolean>(false);
const selectedDeviceId = ref<string>("");
const checkedDevicesIds = ref<any>([]);
// #endregion

// #region Computed
const selectedDevice = computed<Device>(() => 
	selectedDeviceId.value
		? devicesStore.devices.find((device) => device.id === selectedDeviceId.value) ?? null
		: null
	);
// #endregion

// #region Functions
function onAddDevice(): void {
	isDeviceConfOpen.value = true;
}

function onCancelDeviceConf(): void {
	isDeviceConfOpen.value = false;
	selectedDeviceId.value = "";
}

async function onConfirmDeviceConf(deviceConf: Device): Promise<void> {
	const isCreation = !deviceConf.id;

	if (isCreation) {
		try {
			await devicesStore.addDevice(deviceConf);

			isDeviceConfOpen.value = false;
			selectedDeviceId.value = "";
		} catch (error) {
			console.error("An error occured while creating the device:", error);
		}

		return;
	}

	 await devicesStore.modifyDevice(deviceConf);

	isDeviceConfOpen.value = false;
	selectedDeviceId.value = "";
}

async function onDeleteDevices(): Promise<void> {

	// On supprime d'abord les devices côté backend, et si la suppression réussit, on met à jour le store pour supprimer les devices côté frontend.
	await devicesStore.removeDevices(checkedDevicesIds.value);
	checkedDevicesIds.value = [];
}

function onEditDevice(id: string): void {
	isDeviceConfOpen.value = true;
	selectedDeviceId.value = id;
}
// #endregion

// #region Lifecycles

// Charge les devices au moment où le composant est monté.
// On ne bloque pas le rendu : l'UI se mettra à jour automatiquement
// lorsque le store aura terminé de récupérer les données.
onMounted( () => {
	 devicesStore.refreshDevices();
});


// #endregion
</script>
