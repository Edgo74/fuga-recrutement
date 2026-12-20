# FUGA recrutement : note de rendu

**Lien (à ouvrir sur téléphone) :** https://fuga-recrutement.vercel.app · **Code :** https://github.com/Edgo74/fuga-recrutement
Pas de connexion : on choisit son rôle en haut (RH ou Manager / chef). Quatre candidats de démo sont à des étapes différentes, et un entretien enregistré permet de tester l'IA en un clic.

## Choix techniques, et ce que j'ai laissé de côté

- **Next.js, Supabase (base + stockage privé), Vercel, OpenAI.** Mise en ligne automatique à chaque mise à jour.
- **Une fiche par candidat, 5 étapes.** L'accueil de chaque rôle affiche ce qu'il a à faire, car le problème décrit, c'est l'information qui se perd entre la RH et le terrain. Chaque fiche garde son historique (qui a fait quoi, quand).
- **Rappel Slack 2 h avant l'essai**, programmé chez Slack, et reprogrammé si la date change.
- **L'audio va directement du téléphone au stockage privé** : un long entretien ne bloque pas le serveur.
- **Débrief en 30 secondes :** oui ou non en un geste, des pastilles (une phrase en plus si besoin), puis seulement les champs du contrat (CDI : début ; CDD : début et fin ; extra : début, fin et heures par semaine).
- **Validation RH :** pièces à réunir, et rappel de la DPAE à faire avant la première heure de travail.
- **Laissé de côté :** la connexion et les droits par restaurant, les vraies API Skello et Payfit (simulées), la lecture du CV, les notifications hors Slack.

## Comment je vérifie ce que l'IA produit

- **Chaque constat du rapport cite la phrase exacte de l'entretien qui le prouve.** Le code vérifie automatiquement que cette citation existe bien dans la transcription. Sinon, la citation est retirée et le constat est marqué « à vérifier ». Un point important non abordé est signalé « Non mentionné dans l'entretien ».
- **La réponse suit un format structuré strict** (4 rubriques), donc l'affichage n'est jamais cassé.
- **Les consignes interdisent les suppositions** et tout ce qui touche à la vie privée (santé, famille, origine).
- **Rien ne part sans un humain :** le manager relit, corrige puis valide. La transcription complète reste consultable.
- **Le code, écrit avec Claude Code :** 52 tests automatiques sur les règles métier, pannes simulées (base, IA, Slack), et parcours complet testé sur iPhone : 7 bugs réels trouvés et corrigés.

## Brancher vraiment Skello et Payfit

Les deux cartes de l'app montrent déjà les données exactes qui seraient envoyées (JSON dépliable).

- **Skello** n'a pas d'API publique documentée : l'accès passe par son programme partenaire. Avec cet accès, on crée le créneau d'essai au planning du restaurant dès que la date est fixée, modifié ou supprimé si elle change.
- **Payfit** a une API partenaire (OAuth). Après la validation RH, on crée le salarié et son contrat, et Payfit l'invite à saisir lui-même ses données sensibles (numéro de sécurité sociale, IBAN), que l'outil ne stocke jamais. Plan B si l'API ne le permet pas : un export que la RH importe.
- **Dans les deux cas :** chaque étape (essai fixé, embauche validée) déclenche l'envoi, relancé automatiquement en cas d'erreur, et l'identifiant Skello ou Payfit est gardé sur la fiche pour éviter les doublons.

## Avec 2 semaines de plus

1. **Connexion et droits :** la RH voit tout, un manager ne voit que son restaurant.
2. **Tester l'IA sur une vingtaine de vrais entretiens** (bruit de salle, accents) et mesurer combien de citations sont rejetées.
3. **Brancher Skello et Payfit** pour de vrai.
4. **Relancer le manager** quand le débrief n'est pas rempli le lendemain de l'essai.
5. **Lire le CV** pour préremplir la fiche et préparer les questions d'entretien.
