# FUGA · suivi des candidats en essai : plan

Cas pratique, stage Product Engineer IA (Margot Thomas). À rendre **avant lundi 21/12 à 9 h** :
1. le lien en ligne, testable sur téléphone ;
2. le code sur GitHub ;
3. une page maximum.

Échange de 30 minutes le 21/12 : 10 minutes de démo, puis 20 minutes de questions. Budget annoncé : environ 4 à 6 h, on ne cherche pas un produit fini.

## Le parcours (énoncé)

1. **RH** : créer la fiche (CV, poste salle ou cuisine, contrat CDI, CDD ou extra, notes).
2. **Manager / chef** : enregistrer l'entretien → rapport IA (points forts, vigilance, expérience, disponibilités) → date d'essai.
3. **Automatique** : rappel Slack 2 h avant l'essai (nom, heure d'arrivée, poste).
4. **Manager / chef** : débrief (oui/non, explication, puis champs selon le contrat).
5. **RH** : valider le rapport → fiche salarié prête pour Payfit.

Skello et Payfit sont **simulés** : on montre ce qui serait envoyé.

## Décisions

- **D-1 Stack.** Next.js 15 (App Router, TypeScript, Tailwind), Supabase (Postgres + stockage pour les CV et les audios), Vercel, OpenAI (transcription + rapport en JSON strict). C'est la stack déjà maîtrisée (GMAO Tycoon).
- **D-2 Pas de connexion.** Un sélecteur de rôle (RH / Terrain) en haut. Le testeur ouvre le lien sur son téléphone et peut tout essayer. Les vrais rôles et droits figurent dans la liste « 2 semaines de plus ».
- **D-3 Le rappel H-2 est un vrai rappel.** On utilise l'API Slack `chat.scheduleMessage` : quand la date d'essai est fixée, Slack programme lui-même le message à l'heure de l'essai moins 2 h. Pas de tâche planifiée à faire tourner. Si la date change, on supprime le message programmé et on le reprogramme (son identifiant est gardé en base). Un bouton « envoyer maintenant (test) » permet de le montrer en démo.
- **D-4 L'IA est vérifiable.** Chaque point du rapport cite la phrase exacte de l'entretien qui le justifie. Si une information n'est pas dans l'audio, le rapport affiche « non mentionné ». Le manager corrige avant de valider. La transcription complète reste consultable.
- **D-5 Données de test intégrées.**
  - 1 enregistrement d'entretien de 2 min (voix OpenAI, dialogue manager / candidat) à tester en 1 clic.
  - 2 CV fictifs.
  - 4 candidats déjà à des étapes différentes.
  - Les restaurants vérifiés publiquement : Laïa Monceau, Francette, Riviera Fuga, Fuga R, Fougue.
- **D-6 Débrief rapide sur téléphone.** Des pastilles à toucher (« ponctuel », « à l'aise en coup de feu »…) pré-remplissent l'explication. Les champs de dates et d'heures changent selon le contrat.
- **D-7 Sorties simulées lisibles.** Une carte « créneau d'essai pour Skello » et une carte « fiche salarié pour Payfit », chacune avec le JSON exact dépliable. Côté RH : un rappel DPAE (déclaration obligatoire avant la première heure de travail) et la checklist des pièces à demander.
- **D-8 Ce que chacun doit faire maintenant.** L'accueil de chaque rôle liste ses actions en attente (RH : « 1 rapport à valider » ; Terrain : « 1 débrief à remplir »). C'est le vrai problème décrit par FUGA : l'information se perd entre RH et terrain.
- **D-9 Historique.** Chaque fiche garde sa chronologie : qui a fait quoi, et quand.

## Volontairement laissé de côté

- La connexion et les droits par établissement.
- Les vraies API Skello et Payfit.
- Les notifications autres que Slack.
- L'analyse automatique du CV.

## Étapes de construction

1. Le socle : schéma Supabase, données de démo, sélecteur de rôle, liste des candidats, écran d'une fiche avec ses 5 étapes.
2. L'étape 1 : création de la fiche et envoi du CV.
3. L'étape 2 : enregistrement ou fichier audio → transcription → rapport IA avec citations → corrections → date d'essai.
4. L'étape 3 : Slack (programmé à H-2, plus le bouton de test).
5. Les étapes 4 et 5 : débrief selon le contrat, validation RH, cartes Skello et Payfit.
6. Les audios de démo, le design, le test complet sur iPhone et la page d'explication.

## Comptes à créer (Adam)

- Le dépôt GitHub `fuga-recrutement`.
- Un projet Supabase (région UE).
- Un espace Slack de test avec une application bot (droit `chat:write`) et un canal `#essais`.
- Une clé OpenAI (celle de la GMAO convient).
