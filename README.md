# FUGA recrutement

Suivi des candidats en essai pour les restaurants FUGA : de la fiche RH jusqu'à la fiche salarié prête pour Payfit.

**En ligne :** https://fuga-recrutement.vercel.app (pensé pour le téléphone). Pas de connexion : on choisit son rôle en haut de l'écran, RH ou Manager / chef.

La note de rendu (choix, vérification de l'IA, Skello et Payfit, suite) est dans [docs/explication.md](docs/explication.md) ([PDF](docs/explication.pdf)).

## Le parcours

| Étape | Qui | Ce qui se passe |
|---|---|---|
| 1. Fiche candidat | RH | CV, poste (salle ou cuisine), contrat (CDI, CDD, extra), notes |
| 2. Entretien et rapport | Manager / chef | Enregistrement ou fichier audio → transcription → rapport IA (points forts, vigilance, expérience, disponibilités), chaque constat appuyé par une citation vérifiée → relecture → date d'essai |
| 3. Rappel avant l'essai | Automatique | Message Slack programmé 2 h avant (nom, heure, poste), créneau d'essai pour Skello (simulé) |
| 4. Débrief | Manager / chef | Oui ou non, explication, puis les champs du contrat : début (CDI), début et fin (CDD), début, fin et heures par semaine (extra) |
| 5. Validation RH | RH | Pièces à réunir, validation, fiche salarié pour Payfit (simulée), rappel DPAE |

## Tester en 2 minutes

1. Rôle **Manager / chef** → Inès Morel → « Analyser cet entretien de démo » : le rapport IA arrive en 10 à 20 secondes.
2. Fixer une date d'essai : le rappel Slack est programmé. « Envoyer le rappel maintenant (test) » le poste tout de suite.
3. Lucas Ferreira → remplir le débrief.
4. Rôle **RH** → Sarah Nguyen → cocher les pièces → « Valider l'embauche » → « DPAE faite ».

## Stack

Next.js 15 (App Router, TypeScript, Tailwind), Supabase (Postgres et stockage privé, accès uniquement côté serveur), OpenAI (`gpt-4o-transcribe` pour la transcription, `gpt-5.4-mini` en JSON strict pour le rapport), API Slack (`chat.scheduleMessage`), Vercel.

| Où | Quoi |
|---|---|
| `src/lib/ia.ts` | Transcription, rapport, contrôle des citations |
| `src/lib/slack.ts` | Rappel programmé, annulation, envoi de test |
| `src/lib/integrations.ts` | Données envoyées à Skello et à Payfit (simulées) |
| `src/lib/etapes.ts` | Étape en cours et prochaine action de chaque rôle |
| `src/app/actions.ts` | Toutes les actions (server actions) |
| `supabase/migrations/0001_schema.sql` | Schéma de la base |

## Lancer en local

```bash
npm install
cp .env.example .env.local   # remplir Supabase, OpenAI, Slack
# exécuter supabase/migrations/0001_schema.sql dans l'éditeur SQL de Supabase
node --env-file=.env.local scripts/seed.mjs   # données de démo
npm run dev
```

## Tests

```bash
npm test                # 52 tests : étapes du dossier, Skello, Payfit, message Slack, contrôle des citations, pannes Slack
npm run test:mutation   # Stryker : vérifie que les tests détectent les erreurs introduites dans le code
```
