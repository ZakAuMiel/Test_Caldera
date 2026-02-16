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

				<!-- Ink slot circles -->
				<div class="ink-selector-row">
					<div
						v-for="(ink, index) in inkSlots"
						:key="'slot-circle-' + index"
						class="ink-slot-circle"
						:class="{filled : ink}"
						:style="ink ? { backgroundColor: ink.color } : undefined"
						@click="openInkMenu($event, index)"
					/>
				</div>

				<!-- Ink slot labels -->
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

			<div
				v-if="menuOpen"
				class="contextual-menu"
				:style="{ position: 'fixed', left: menuX + 'px', top: menuY + 'px' }"
				>
				<div
					v-for="ink in SELECTABLE_INKS"
					:key="ink.name"
					class="contextual-menu-item"
					@click="onSelectInk(ink)"
				>
					{{ ink.name }}
				</div>
			</div>


			<!-- Ink selection menu -->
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

// #region Ink selector menu state
/**
 * Menu contextuel pour sélectionner une encre pour un slot donné.
 * - menuOpen: affiche/masque le menu
 * - menuX/menuY: position écran (px) au moment du clic
 * - activeInkSlotIndex: index du slot (0..8) à modifier
 */
const menuOpen = ref(false);
const menuX = ref(0);
const menuY = ref(0);
const activeInkSlotIndex = ref<number | null>(null);
// #endregion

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
function toInkSlots(inks?: Ink[]): Array<Ink | null> {

	const slots: Array<Ink | null> = [...(inks ?? [])];
	while (slots.length < INK_SLOT) {
		slots.push(null);
	}
	return slots.slice(0, INK_SLOT);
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
function fromInkSlots(inkSlot: Array<Ink | null>): Ink[] {
	return inkSlot.filter((ink): ink is Ink => ink !== null);
}

// #region InkMenu
 function openInkMenu(event: MouseEvent, slotIndex: number) {

	// Alt + click : on vide le slot au lieu d'ouvrir le menu
	if (event.altKey) {
		inkSlots.value[slotIndex] = null;
		closeInkMenu();
		return;
	}
	
	activeInkSlotIndex.value = slotIndex;
	menuX.value = event.clientX;
	menuY.value = event.clientY;
	menuOpen.value = true;
}

function closeInkMenu() {
	menuOpen.value = false;
	activeInkSlotIndex.value= null;
}

function onSelectInk(ink: Ink) {
	if (activeInkSlotIndex.value === null) return;

	inkSlots.value[activeInkSlotIndex.value] = ink;

	closeInkMenu();
}

// #endregion


function setDeviceEditorToDefaultValues() {
	deviceEditorId.value = DEFAULT_DEVICE_VALUES.id;
	deviceEditorName.value = DEFAULT_DEVICE_VALUES.name;
	inkSlots.value = Array(INK_SLOT).fill(null);
	closeInkMenu();
}

function onCancelDeviceConf(): void {
	setDeviceEditorToDefaultValues();

	emit("cancel");
}

/**
 * On envoie au parent :
 * - id
 * - name
 * - inks (sans les slots vides)
 *
 * La logique métier des 9 slots reste locale à l'éditeur.
 */
function onConfirmDeviceConf(): void {
	emit("confirm", {
		id: deviceEditorId.value,
		name: deviceEditorName.value,
		inks: fromInkSlots(inkSlots.value),
	});
}
// #endregion

// #region Watchers
watch(
	() => props.device,
	() => {

		// Ferme le menu si on change de device
		closeInkMenu();

		if (props.device) {
			deviceEditorId.value = props.device.id;
			deviceEditorName.value = props.device.name;
			// On transforme les inks du device en 9 slots fixes
			// pour correspondre à l'UI du Ink Selector.
			inkSlots.value = toInkSlots(props.device.inks);
		} else {
			setDeviceEditorToDefaultValues();
		}
	},
	{ deep: true, immediate: true },
);
// #endregion
</script>
