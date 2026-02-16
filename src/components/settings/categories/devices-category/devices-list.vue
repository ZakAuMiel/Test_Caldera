<template>
	<div class="settings-category-panel">
		<!-- Actions -->
		<div class="d-flex justify-content-end gap-1 mb-2">
			<img
				class="button-icon"
				:src="deviceDelete"
				@click="onDeleteDevices"
			/>
			<img
				class="button-icon"
				:src="deviceAdd"
				@click="onAddDevice"
			/>
		</div>

		<!-- List -->
		<div class="settings-list">
			<div
				v-for="device of devicesStore.devices"
				:key="device.id"
				class="list-item d-flex gap-3"
			>
				<input
					type="checkbox"
					:checked="checkedDevicesIds.includes(device.id)"
					@change="onCheckDeviceItem(device.id)"
				/>

				<div
					class="item"
					:class="{
						selected: selectedDeviceId === device.id,
						invalid: isDeviceInvalid(device),
					}"
					@click="onSelectDeviceItem(device.id)"
					@mouseenter="onMouseoverDeviceItem(device.id)"
					@mouseleave="onMouseoverDeviceItem('')"
				>
					{{ device.name }}

					<!-- Alerte par device : indique un device existant qui ne respecte pas la règle métier (CMYK) -->
					<span
						v-if="isDeviceInvalid(device)"
						class="warning-icon"
						title="Invalid inks (CMYK required)"
					>
						⚠
					</span>
				</div>
			</div>
		</div>
	</div>
</template>


<script setup lang="ts">
import clone from "lodash.clonedeep";
import { ref } from "vue";

import { checkDeviceValidity } from "@src/helpers";
import { useDevicesStore } from "@src/stores";

import deviceDelete from "@src/assets/icons/device-delete.svg";
import deviceAdd from "@src/assets/icons/device-add.svg";

interface Props {
	checkedDevicesIds: any;
	selectedDeviceId?: string;
}

const props = withDefaults(defineProps<Props>(), {
	selectedDeviceId: null,
});

type Emits = {
	"add-device";
	"delete-devices";
	"update:checked-devices-ids": [newCheckedDevicesIds: any];
	"update:selected-device-id": [newSelectedDeviceId: string];
};

const emit = defineEmits<Emits>();

// =====================================================
// STORE
// =====================================================

/**
 * Store contenant la liste des devices.
 */
const devicesStore = useDevicesStore();

// =====================================================
// VALIDATION PAR DEVICE
// =====================================================

/**
 * Détermine si un device est invalide selon la règle métier
 * (ex: CMYK obligatoire).
 *
 * On réutilise checkDeviceValidity afin d'éviter toute duplication
 * de logique métier côté UI.
 */
function isDeviceInvalid(device: any): boolean {
	return typeof checkDeviceValidity(device) === "string";
}

// =====================================================
// UI STATE
// =====================================================

const highlightedDeviceId = ref<string>("");

// =====================================================
// EVENTS
// =====================================================

function onAddDevice(): void {
	emit("add-device");
}

function onCheckDeviceItem(id: unknown): any {
	const newCheckedDevicesIds = clone(props.checkedDevicesIds);

	if (newCheckedDevicesIds.includes(id)) {
		newCheckedDevicesIds.splice(newCheckedDevicesIds.indexOf(id), 1);
	} else {
		newCheckedDevicesIds.push(id);
	}

	emit("update:checked-devices-ids", newCheckedDevicesIds);
}

function onDeleteDevices(): void {
	emit("delete-devices");
}

function onMouseoverDeviceItem(id: string): void {
	highlightedDeviceId.value = id;
}

function onSelectDeviceItem(id: string): void {
	emit("update:selected-device-id", id);
}
</script>
