# Technical Assessment – Ink Selector Feature

## Temps passé

J’ai consacré environ deux jours à la réalisation de ce test :

- Dimanche : environ 17h → 22h  
- Lundi : environ 15h → 20h  

Soit un peu plus de 10 heures au total.

---

# Démarche générale

Avant de commencer l’implémentation, j’ai pris le temps de lire attentivement le README et d’analyser l’architecture existante :

- Vue + Pinia  
- Un mock backend (`DEVICES_API`)  
- Des helpers centralisant la validation métier  
- Plusieurs `TODO` présents dans le code et dans les tests  

Une partie importante du travail a consisté à comprendre les incohérences entre :

- Le README (source de vérité métier)  
- Le code existant  
- Les tests fournis  

---

# Difficultés rencontrées au début

## Raccourci Alt + Shift

Le raccourci clavier Alt + Shift pour ouvrir le menu m’a initialement posé problème.

Au départ, je pensais que le raccourci ne fonctionnait pas à cause :

- D’un conflit système (Windows utilise aussi Alt + Shift pour changer de langue clavier).
- Du fait que j’ai acheté un clavier QWERTY le jour où j’ai commencé le test, ce qui m’a fait suspecter un problème lié au passage AZERTY / QWERTY.

Après investigation, j’ai compris que le comportement était en réalité volontairement incomplet : le raccourci n’était simplement pas implémenté correctement.

Le bouton “open menu” un peu brut que l’on voit dans l’interface vient de cette phase de debug.  
Il m’a servi à isoler le problème avant d’identifier que le raccourci clavier devait être géré explicitement.

Une fois ce point clarifié, l’implémentation du raccourci est devenue simple, mais la phase d’analyse m’a pris un peu de temps.

---

## Problèmes de réactivité

Au début, lors de la création ou de la modification d’un device, l’interface ne se mettait pas toujours à jour immédiatement.  
Certains changements n’étaient visibles qu’après navigation.

La cause était un partage de références entre :

- Le mock backend (`DEVICES_API`)  
- Le store Pinia  

Des mutations locales combinées à des mutations backend entraînaient un comportement imprévisible.

Solution mise en place :

- Considérer le backend comme unique source de vérité.  
- Supprimer toute mutation locale directe.  
- Appeler systématiquement `refreshDevices()` après création / modification / suppression.  
- Introduire un clonage défensif afin d’éviter les références partagées.  

---

## Doublons lors de la création

À un moment, un clic sur “Add” créait deux devices.

Cela provenait d’un mélange entre mutation locale et mutation backend.

La correction a consisté à simplifier le flux :

- `createDevice()` côté backend  
- puis `refreshDevices()` côté store  
- aucune modification locale intermédiaire  

---

## Clarification des types : Device vs NewDevice

Le projet initial utilisait uniquement le type `Device`, qui contient un `id`.

Lors de la création d’un nouveau device, cet `id` n’existe pas encore.  
Cela obligeait à faire des cast (`as Device`) peu propres.

J’ai donc introduit un type `NewDevice`, basé sur `Device` sans l’`id`.  
Ce type n’existait pas dans le projet initial.

Cela permet désormais de distinguer clairement :

- La création (`NewDevice`)  
- L’édition (`Device`)  

Ce changement rend le contrat plus clair entre l’UI, le store et le mock backend.

---

# Alignement avec le README

Le README précise :

- Un device peut être créé sans nom.  
- Les encres Cyan, Magenta, Yellow et Black sont obligatoires.  
- Il y a toujours 9 slots.  
- Les `TODO` doivent être décommentés lorsque nécessaire.  

## Nom optionnel

La validation du nom a été supprimée dans `checkDeviceValidity` afin d’être conforme à la spécification.

## CMYK obligatoire

La validation CMYK a été activée dans `helpers.ts`.

La fonction `checkDeviceInksValidity` a été sécurisée pour gérer les cas où `inks` est `undefined`.

---

# Mise à jour des tests

Initialement, les tests considéraient valide un device sans Yellow.  
Les encres étaient commentées dans les fixtures, avec des `TODO`.

Après activation de la règle métier CMYK :

- Les fixtures ont été mises à jour pour inclure les 4 encres obligatoires.  
- Les `TODO` ont été décommentés conformément aux instructions.  
- Tous les tests passent désormais avec la règle métier active.  

---

# Implémentation de l’Ink Selector

## Règles respectées

- Toujours 9 slots.  
- Click sur un slot → ouverture du menu contextuel.  
- Alt + Click → suppression de l’encre.  
- Conversion explicite des slots UI vers un tableau backend de 9 encres.  
- Validation centralisée dans `checkDeviceValidity`.  

## Amélioration UX

Lors de la création d’un nouveau device, les encres CMYK sont pré-remplies automatiquement afin de faciliter la configuration.

---

# Gestion des devices existants non conformes

Certains devices présents dans le mock ne respectent pas la règle CMYK.

Plutôt que de modifier la section DO NOT EDIT :

- Un indicateur visuel est affiché dans la liste pour signaler les devices invalides.  
- La validation métier existante est réutilisée.  
- Aucune duplication de logique n’a été introduite.  

---

# Utilisation de l’IA

J’ai utilisé l’IA ponctuellement pour :

- Vérifier certains choix d’architecture.  
- Clarifier des comportements Vue / TypeScript.  
- Structurer ma réflexion lors de blocages.  

La compréhension du projet, le debugging, l’alignement entre README et tests, ainsi que les décisions d’implémentation ont été réalisés manuellement.

L’IA a servi d’outil d’accompagnement, non de générateur automatique de solution.

---

# État final

- Tous les tests passent.  
- Le nom est optionnel.  
- Les encres CMYK sont obligatoires.  
- Il y a toujours 9 slots.  
- Les données legacy sont signalées.  
- L’architecture est cohérente et les responsabilités sont bien séparées (UI / Store / Domaine).
