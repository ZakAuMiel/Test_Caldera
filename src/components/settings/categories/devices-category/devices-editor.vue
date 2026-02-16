<template>
	<div class="settings-category-panel">
		<h1>Device configuration</h1>

		<div class="d-flex flex-column gap-3">
			<!-- Name configuration -->
			<div class="d-flex flex-column gap-2">
				<label id="device-name"> Name </label>
				<input
					for="device-name"
					type="text"
					v-model="deviceEditorName"
				/>
			</div>

			<!-- Ink configuration --><!-- Ink slots -->
			<div class="ink-selector">
				<div class="ink-selector-row">
					<div
						v-for="(_, index) in inkSlots"
						:key="'slot-number-' + index"
						class="ink-slot-number"
					>
						{{ index + 1 }}
					</div>
				</div>

				<div class="ink-selector-row">
					<div
						v-for="(ink, index) in inkSlots"
						:key="'slot-circle-' + index"
						class="ink-slot-circle"
						:class="{filled : ink}"
						:style="ink ? { backgroundColor: ink.color } : undefined"
					/>
				</div>

				<div class="ink-selector-row">
					<div
						v-for="(ink, index) in inkSlots"
						:key="'slot-label-' + index"
						class="ink-slot-label"
					>
						{{ ink ? ink.shortName : "-" }}
					</div>
				</div>
			</div>


			<div class="d-flex justify-content-end gap-2">
				<button
					class="button button-outline-primary"
					@click="onCancelDeviceConf"
				>
					Cancel
				</button>
				<button
					class="button button-primary"
					@click="onConfirmDeviceConf"
				>
					Confirm
				</button>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, watch } from "vue";

import type { Device, Ink } from "@src/common/types";

interface Props {
	device: Device | null;
}

const props = defineProps<Props>();

type Emits = {
	cancel;
	confirm: [savedDevice: Device];
};

const emit = defineEmits<Emits>();

// #region DO NOT EDIT
// By default, ink slot value must be 9.
const INK_SLOT = 9;

// Inks available for your device ink set.
const SELECTABLE_INKS: Readonly<Ink[]> = [
	{ name: "Cyan", color: "rgb(0, 255, 255)", shortName: "C" },
	{ name: "Magenta", color: "rgb(255, 0, 255)", shortName: "M" },
	{ name: "Yellow", color: "rgb(255, 255, 0)", shortName: "Y" },
	{ name: "Black", color: "rgb(0, 0, 0)", shortName: "K" },
	{ name: "White", color: "rgb(255, 255, 255)", shortName: "W" },
	{ name: "Light Cyan", color: "rgb(127, 255, 255)", shortName: "c" },
	{ name: "Light Magenta", color: "rgb(255, 127, 255)", shortName: "m" },
	{ name: "Light Yellow", color: "rgb(255, 255, 127)", shortName: "y" },
];
// #endregion

// #region Data
const DEFAULT_EMPTY_INK = Object.freeze({
	name: "-",
	color: "",
	shortName: "-",
});
const DEFAULT_DEVICE_VALUES = Object.freeze({
	id: "",
	name: "",
	inks: Array(INK_SLOT).fill(DEFAULT_EMPTY_INK),
});

const deviceEditorId = ref<string>("");
const deviceEditorName = ref<string>("");

/**
 * inkSlots représente l'état local des 9 emplacements d'encre
 * affichés dans l'éditeur.
 *
 * On utilise un tableau de longueur fixe (INK_SLOT = 9).
 * Chaque case peut contenir :
 *   - un objet Ink (slot rempli)
 *   - null (slot vide)
 *
 * Important :
 * On ne modifie PAS directement props.device.
 * L'édition se fait en local, puis on envoie le résultat au moment du confirm.
 */
const inkSlots = ref<Array<Ink | null>>(Array(INK_SLOT).fill(null));
// #endregion

// #region Functions
/**
 * Transforme le tableau d'inks provenant du device
 * en un tableau de 9 slots utilisables par l'UI.
 *
 * - Si inks est undefined → on part d'un tableau vide.
 * - On complète avec null jusqu'à atteindre 9 éléments.
 * - On coupe si jamais il y en a plus de 9.
 *
 * Cela garantit que l'UI a TOUJOURS exactement 9 cases.
 */
function toInkSlot(inks?: Ink[]): Array<Ink | null> {
	const inkSlot = Array(INK_SLOT).fill(null);

	const slot: Array<Ink | null> = [...(inks ?? [])];
	while (slot.length < INK_SLOT) {
		slot.push(null);
	}
	return slot.slice(0, INK_SLOT);
}

/**
 * Convertit les 9 slots de l'éditeur en tableau d'inks propre
 * avant envoi au parent.
 *
 * On supprime simplement les slots vides (null).
 *
 * Le Device final reste compatible avec :
 * inks?: Ink[]
 */
function fromInkSlot(inkSlot: Array<Ink | null>): Ink[] {
	return inkSlot.filter((ink): ink is Ink => ink !== null);
}

function setDeviceEditorToDefaultValues() {
	deviceEditorId.value = DEFAULT_DEVICE_VALUES.id;
	deviceEditorName.value = DEFAULT_DEVICE_VALUES.name;
	inkSlots.value = Array(INK_SLOT).fill(null);
}

function onCancelDeviceConf(): void {
	setDeviceEditorToDefaultValues();

	emit("cancel");
}

function onConfirmDeviceConf(): void {
	emit("confirm", {
		id: deviceEditorId.value,
		name: deviceEditorName.value,
	/**
	 * On envoie au parent :
	 * - id
	 * - name
	 * - inks (sans les slots vides)
	 *
	 * La logique métier des 9 slots reste locale à l'éditeur.
	 */
		inks: fromInkSlot(inkSlots.value),
	});
}
// #endregion

// #region Watchers
watch(
	() => props.device,
	() => {
		if (props.device) {
			deviceEditorId.value = props.device.id;
			deviceEditorName.value = props.device.name;
			// On transforme les inks du device en 9 slots fixes
			// pour correspondre à l'UI du Ink Selector.
			inkSlots.value = toInkSlot(props.device.inks);
		} else {
			setDeviceEditorToDefaultValues();
		}
	},
	{ deep: true, immediate: true },
);
// #endregion
</script>
