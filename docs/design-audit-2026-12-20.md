# Audit design — 20/12/2026

Méthode : skill `design-audit`, adaptée à un outil interne mobile. Pages capturées en 390×844 (prod puis local après correctifs) : accueil RH, accueil terrain, nouveau candidat, et les 4 fiches de démo (une par étape). Mesures automatiques : tailles et familles de police, éléments fixes, cibles tactiles de moins de 38 px, vue floutée (« squint »), contrastes des paires de couleurs.

**Hypothèses, non confirmées par FUGA** : objectif = clarté et rapidité pour un manager en plein service, sur téléphone ; ton = sobre, méditerranéen, pas « SaaS ».

## Notes (1 à 5)

| Critère | Avant | Après | Raison |
|---|---|---|---|
| C1 Première impression | 3 | 4 | Palette olive/zeste propre au sujet, mais police système = rendu générique. Corrigé. |
| C2 Hiérarchie | 4 | 4 | « N choses à faire » en tête, pastille d'action par carte ; la vue floutée garde titre + cartes lisibles. |
| C3 Typographie | 2 | 4 | Bricolage/Figtree déclarées mais jamais appliquées (mesuré : 100 % `-apple-system`/Segoe). |
| C4 Couleur | 4 | 4 | Une couleur d'action (olive), zeste réservé à « à faire », sémantique ok/alerte séparée. |
| C5 Espace, rythme | 4 | 4 | Gaps réguliers, frise d'étapes alignée. |
| C6 Images | — | — | Pas d'images : sans objet pour un outil interne. |
| C7 Composants | 3 | 4 | « Envoyer le rappel (test) » ressemblait à du texte. Devenu un bouton secondaire. |
| C8 Cohérence | 4 | 4 | Mêmes pastilles, cartes et en-têtes d'étape sur toutes les fiches. |
| C9 Mouvement | 3 | 3 | Quasi aucun, ce qui convient (reduced-motion respecté). |
| C10 Mobile | 4 | 4 | Mobile d'abord, colonne unique, champs pleine largeur. |
| C11 Finitions | 3 | 4 | Polices + cibles corrigées ; reste : pas de mode sombre (choix assumé, usage en plein jour). |
| S1 Action principale | 5 | 5 | Un seul bouton plein par écran (« Nouveau candidat », « Valider l'embauche »). |
| S2 Contraste | 5 | 5 | Toutes les paires ≥ 4,5:1 (doux/fond 5,23 ; blanc/olive 9,75 ; encre/zeste 9,10 ; alerte/blanc 5,73). |
| S3 Au-dessus de la ligne de flottaison | 5 | 5 | Accueil : la tâche du jour est visible sans défiler. |
| S4 Cibles tactiles | 2 | 4 | Avant : sélecteur RH/terrain 32 px, Appeler/Écrire/CV 32 px, Retour 19 px, rappel 20 px. Après : 40–44 px. |

## Corrigé

1. **Polices** : les variables `next/font` étaient sur `<body>`, alors que `--font-sans` est résolue sur `:root`. Déplacées sur `<html>` (`layout.tsx`).
2. **Cibles tactiles** ≥ 40 px : sélecteur de rôle, Voir le CV / Appeler / Écrire, ← Retour (zone agrandie, même rendu), bouton de test du rappel.
3. **Bouton de test du rappel** : contour + forme de bouton pour qu'il se lise comme cliquable.

Restant sous 38 px, volontairement : le logo de l'en-tête, les cases à cocher (toute la ligne est cliquable), les radios masqués derrière les pastilles Salle/Cuisine.

## Limites

- Pas de benchmark concurrent (étape du skill sautée : outil interne, 4 h de cas pratique).
- Testé dans Edge en émulation mobile, pas sur un vrai iPhone.
- Les objectifs de marque sont des hypothèses, à confirmer avec l'équipe.
