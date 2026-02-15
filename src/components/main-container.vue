<template>
	<div class="w-100 h-100 position-relative">
		<div class="p-3 d-flex flex-column justify-content-between gap-3 text-white">
			<h1>Welcome in the Technical Assessment 2024 of Caldera!</h1>
			Press the "Alt + Shift" shortcut to open the settings.


		<div class="d-flex flex-column justify-content-between gap-3 text-white">Click the button below to open the settings if you can't use the shortcut. </div>

			<button class="button button-primary " @click="isSettingsOpen = !isSettingsOpen">Open Settings</button>

		</div>

		<settings-container v-if="isSettingsOpen" />
	</div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";
import SettingsContainer from "@src/components/settings/settings-container.vue";

// State : si true, le menu des paramètres est ouvert via v-if 
const isSettingsOpen = ref(false);


/**
 * Keyboard shortcut : "Alt + Shift" pour ouvrir le menu des paramètres
 * 
 * Note: j'utilise "keydown" pour détecter la combinaison de touches, et je vérifie si les touches "Alt" et "Shift" sont pressées en même temps. 
 * Si c'est le cas, j'inverse l'état de "isSettingsOpen" pour ouvrir ou fermer le menu des paramètres.
 * 
 * Note: Sur Windows, "Alt + Shift" est souvent utilisé pour changer la langue du clavier. 
 * Il peut donc être intercepté avant d'arriver à l'app.
 * On implémente quand même la demande, et on fournit un fallback pour les utilisateurs qui ne peuvent pas utiliser ce raccourci.
 */
function onGlobalKeyDown(event: KeyboardEvent) {
	if (event.altKey && event.shiftKey) {
		event.preventDefault(); // Empêche le comportement par défaut (changement de langue sous Windows)
		isSettingsOpen.value = !isSettingsOpen.value; // Toggle le menu des paramètres
	}

	//fallback : si l'utilisateur appuie sur "Escape" alors on ferme le menu des paramètres
	if (event.key === "Escape" && isSettingsOpen.value) {
		event.preventDefault();
		isSettingsOpen.value = false;
	}
}

onMounted(() => {
	window.addEventListener("keydown", onGlobalKeyDown);
});

onUnmounted(() => {
	window.removeEventListener("keydown", onGlobalKeyDown);
});

</script>
