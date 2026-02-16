<template>
	<div class="settings-category-panel">
		<h1>Device configuration</h1>

		<div class="d-flex flex-column gap-3">

			<!-- ===================== -->
			<!-- Device name section  -->
			<!-- ===================== -->
			<div class="d-flex flex-column gap-2">
				<label id="device-name"> Name </label>
				<input
					for="device-name"
					type="text"
					v-model="deviceEditorName"
				/>
			</div>

			<!-- ===================== -->
			<!-- Ink selector section  -->
			<!-- ===================== -->
			<div class="ink-selector">

				<!-- Ligne 1 : numéros des slots -->
				<div class="ink-selector-row">
					<div
						v-for="(_, index) in inkSlots"
						:key="'slot-number-' + index"
						class="ink-slot-number"
					>
						{{ index + 1 }}
					</div>
				</div>

				<!-- Ligne 2 : cercles colorés -->
				<div class="ink-selector-row">
					<div
						v-for="(ink, index) in inkSlots"
						:key="'slot-circle-' + index"
						class="ink-slot-circle"
						:class="{ filled: ink }"
						:style="ink ? { backgroundColor: ink.color } : undefined"
						@click="openInkMenu($event, index)"
					/>
				</div>

				<!-- Ligne 3 : abréviations (C, M, Y, K...) -->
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

			<!-- ===================== -->
			<!-- Contextual ink menu  -->
			<!-- ===================== -->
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

			<!-- ===================== -->
			<!-- Validation message   -->
			 <p v-if="isCreating && !canConfirm" class="text-danger">
				CMYK est obligatoire (Cyan, Magenta, Yellow, Black).
			</p>



			<!-- ===================== -->
			<!-- Action buttons       -->
			<!-- ===================== -->
			<div class="d-flex justify-content-end gap-2">
				<button
					class="button button-outline-primary"
					@click="onCancelDeviceConf"
				>
					Cancel
				</button>
				<button
					class="button button-primary"
					:disabled="!canConfirm"
					@click="onConfirmDeviceConf"
				>
					Confirm
				</button>
			</div>

		</div>
	</div>
</template>


<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Device, Ink } from "@src/common/types";

/**
 * Props :
 * Le composant reçoit soit un Device existant,
 * soit null (mode création).
 */
interface Props {
	device: Device | null;
}

const props = defineProps<Props>();

/**
 * Emits :
 * - cancel : fermeture sans sauvegarde
 * - confirm : renvoie le device configuré au parent
 */
type Emits = {
	cancel;
	confirm: [savedDevice: Device];
};

const emit = defineEmits<Emits>();

// =====================================================
// CONSTANTES (DO NOT EDIT)
// =====================================================

/**
 * Nombre fixe de slots d'encre.
 * Contrainte métier imposée par la spec.
 */
const INK_SLOT = 9;

const REQUIRED = ["C", "M", "Y", "K"] as const;

/**
 * Liste des encres sélectionnables.
 * Sert de source pour le menu contextuel.
 */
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

// =====================================================
// ÉTAT LOCAL
// =====================================================

/**
 * Encre vide utilisée pour garantir
 * toujours 9 éléments côté backend.
 */
const DEFAULT_EMPTY_INK = Object.freeze({
	name: "-",
	color: "",
	shortName: "-",
});

const deviceEditorId = ref<string>("");
const deviceEditorName = ref<string>("");

/**
 * Message d'erreur UX (validation CMYK en création).
 */
const errorMessage = ref<string | null>(null);

/**
 * État du menu contextuel.
 */
const menuOpen = ref(false);
const menuX = ref(0);
const menuY = ref(0);
const activeInkSlotIndex = ref<number | null>(null);

/**
 * État local des 9 slots.
 * Chaque slot peut être :
 * - Ink (rempli)
 * - null (vide)
 *
 * On ne modifie jamais directement props.device.
 */
const inkSlots = ref<Array<Ink | null>>(Array(INK_SLOT).fill(null));

// =====================================================
// CONVERSIONS (logique métier locale)
// =====================================================

/// Vérifie la présence de CMYK dans un tableau d'inks.
function hasCMYK(inks: Ink[]): boolean {
	const inkShortNames = inks.map((ink) => ink.shortName);
	return REQUIRED.every((required) => inkShortNames.includes(required));
}

/**
 * Trouve une encre dans SELECTABLE_INKS à partir de son shortName.
 * (Utile pour pré-remplir les 4 premiers slots en création.)
 */
function findInk(shortName: string): Ink {
	const ink = SELECTABLE_INKS.find((i) => i.shortName === shortName);
	if (!ink) throw new Error(`Ink not found: ${shortName}`);
	return ink;
}


/**
 * Génère les 9 slots par défaut pour un nouveau device.
 * Les 4 premiers sont pré-remplis avec CMYK, les autres sont vides.
 */
function getDefaultNewDeviceSlots(): Array<Ink | null> {
	const slots: Array<Ink | null> = Array(INK_SLOT).fill(null);
	slots[0] = findInk("C");
	slots[1] = findInk("M");
	slots[2] = findInk("Y");
	slots[3] = findInk("K");
	return slots;
}



/**
 * Convertit un tableau d'inks backend
 * en 9 slots UI.
 */
function toInkSlots(inks?: Ink[]): Array<Ink | null> {
	const slots: Array<Ink | null> = [...(inks ?? [])];
	while (slots.length < INK_SLOT) {
		slots.push(null);
	}
	return slots.slice(0, INK_SLOT);
}

/**
 * Convertit les slots UI en tableau backend (longueur 9).
 * Les null deviennent DEFAULT_EMPTY_INK.
 */
function toDeviceInks(slots: Array<Ink | null>): Ink[] {
	return slots.map((ink) => ink ?? (DEFAULT_EMPTY_INK as Ink));
}

// =====================================================
// VALIDATION UI (CMYK obligatoire en création)
// =====================================================

const isCreating = computed(() => props.device === null);

const filledInks = computed<Ink[]>(() =>
	inkSlots.value.filter((ink): ink is Ink => ink !== null),
);

const canConfirm = computed(() => {
	// Demandé : CMYK obligatoire uniquement à la création.
	if (!isCreating.value) return true;
	return hasCMYK(filledInks.value);
});

// =====================================================
// LOGIQUE MENU
// =====================================================

function openInkMenu(event: MouseEvent, slotIndex: number) {
	// Reset d'erreur dès qu'on interagit avec les encres
	errorMessage.value = null;

	// Alt + click : vide le slot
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
	activeInkSlotIndex.value = null;
}

function onSelectInk(ink: Ink) {
	// Reset d'erreur dès qu'on sélectionne une encre
	errorMessage.value = null;

	if (activeInkSlotIndex.value === null) return;

	inkSlots.value[activeInkSlotIndex.value] = ink;
	closeInkMenu();
}

// =====================================================
// ACTIONS PRINCIPALES
// =====================================================

function setDeviceEditorToDefaultValues() {
	deviceEditorId.value = "";
	deviceEditorName.value = "";
	inkSlots.value = getDefaultNewDeviceSlots();
	errorMessage.value = null;
	closeInkMenu();
}

function onCancelDeviceConf(): void {
	setDeviceEditorToDefaultValues();
	emit("cancel");
}

/**
 * Envoie toujours 9 inks au backend
 * pour respecter checkDeviceValidity.
 *
 * CMYK obligatoire uniquement en création :
 * - bouton Confirm désactivé si invalide
 * - garde-fou au click (message d'erreur)
 */
function onConfirmDeviceConf(): void {
	errorMessage.value = null;

	if (isCreating.value && !hasCMYK(filledInks.value)) {
		errorMessage.value = "CMYK est obligatoire (Cyan, Magenta, Yellow, Black).";
		return;
	}

	emit("confirm", {
		id: deviceEditorId.value,
		name: deviceEditorName.value ?? "", // on autorise un nom vide, le store gère la validation
		inks: toDeviceInks(inkSlots.value),
	});
}

// =====================================================
// SYNCHRONISATION AVEC PROPS
// =====================================================

/**
 * Quand le device change :
 * - ferme le menu
 * - hydrate les champs
 * - convertit les inks backend en slots UI
 */
watch(
	() => props.device,
	() => {
		closeInkMenu();
		errorMessage.value = null;

		if (props.device) {
			deviceEditorId.value = props.device.id;
			deviceEditorName.value = props.device.name;
			inkSlots.value = toInkSlots(props.device.inks);
		} else {
			setDeviceEditorToDefaultValues();
		}
	},
	{ immediate: true },
);
</script>

