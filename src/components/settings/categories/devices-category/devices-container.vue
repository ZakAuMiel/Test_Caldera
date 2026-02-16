<template>
	<div class="d-flex h-100">
		<!-- ========================= -->
		<!-- Liste des devices (à gauche) -->
		<!-- ========================= -->
		<devices-list
			v-model:checked-devices-ids="checkedDevicesIds"
			:selected-device-id="selectedDeviceId"
			@add-device="onAddDevice"
			@delete-devices="onDeleteDevices"
			@update:selected-device-id="onEditDevice"
		/>

		<!-- ========================= -->
		<!-- Éditeur de device (à droite) -->
		<!-- ========================= -->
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

// =====================================================
// COMPOSABLES
// =====================================================

/**
 * Store Pinia : source de vérité côté frontend.
 * Il se synchronise avec le mock backend via refresh/add/edit/delete.
 */
const devicesStore = useDevicesStore();

// =====================================================
// ÉTAT LOCAL DU CONTAINER
// =====================================================

/**
 * Contrôle l'affichage de l'éditeur (panneau droit).
 * - true  => editor visible
 * - false => editor fermé
 */
const isDeviceConfOpen = ref<boolean>(false);

/**
 * Id du device actuellement sélectionné dans la liste.
 * - "" => aucun device sélectionné (mode création)
 */
const selectedDeviceId = ref<string>("");

/**
 * Liste des ids cochés dans la liste (suppression multiple).
 * Typé any pour l’instant car v-model côté list peut renvoyer un format non strict.
 * (On pourra typer en string[] si besoin.)
 */
const checkedDevicesIds = ref<any>([]);

// =====================================================
// COMPUTED
// =====================================================

/**
 * Device sélectionné pour l’édition.
 * Si aucun id n'est sélectionné → null (mode création).
 *
 * On retrouve le device via le store (source de vérité).
 */
const selectedDevice = computed<Device>(() =>
	selectedDeviceId.value
		? devicesStore.devices.find((device) => device.id === selectedDeviceId.value) ?? null
		: null
);

// =====================================================
// ACTIONS UI
// =====================================================

/**
 * Ouvre l'éditeur en mode création.
 * selectedDeviceId reste vide => DeviceEditor reçoit device=null.
 */
function onAddDevice(): void {
	isDeviceConfOpen.value = true;
}

/**
 * Annule l’édition/création et ferme l’éditeur.
 * On reset aussi l'id sélectionné.
 */
function onCancelDeviceConf(): void {
	isDeviceConfOpen.value = false;
	selectedDeviceId.value = "";
}

/**
 * Handler appelé par DeviceEditor lors du Confirm.
 *
 * - Si deviceConf.id est vide => création
 * - Sinon => modification
 *
 * Le store gère ensuite la synchro avec le mock backend.
 */
async function onConfirmDeviceConf(deviceConf: Device): Promise<void> {
	const isCreation = !deviceConf.id;

	if (isCreation) {
		try {
			// En création : on envoie un payload sans id (NewDevice),
			// l'id sera généré côté backend mock.
			await devicesStore.addDevice({
				name: deviceConf.name,
				inks: deviceConf.inks ?? [],
			});

			// On ferme l'éditeur et on reset la sélection
			isDeviceConfOpen.value = false;
			selectedDeviceId.value = "";
		} catch (error) {
			// Si le mock refuse (validation), on log l'erreur.
			console.error("An error occured while creating the device:", error);
		}

		return;
	}

	// En modification : deviceConf contient déjà un id valide
	await devicesStore.modifyDevice(deviceConf);

	// On ferme l'éditeur et on reset la sélection
	isDeviceConfOpen.value = false;
	selectedDeviceId.value = "";
}

/**
 * Suppression multiple.
 * On délègue la suppression au store, puis on reset la sélection.
 */
async function onDeleteDevices(): Promise<void> {
	await devicesStore.removeDevices(checkedDevicesIds.value);
	checkedDevicesIds.value = [];
}

/**
 * Ouvre l'éditeur en mode édition.
 * On stocke l'id sélectionné, ce qui hydrate selectedDevice.
 */
function onEditDevice(id: string): void {
	isDeviceConfOpen.value = true;
	selectedDeviceId.value = id;
}

// =====================================================
// LIFECYCLE
// =====================================================

/**
 * Chargement initial.
 * On lance refreshDevices après le montage :
 * - on ne bloque pas le rendu initial
 * - la liste se met à jour dès que le store a récupéré les données
 */
onMounted(() => {
	devicesStore.refreshDevices();
});
</script>
