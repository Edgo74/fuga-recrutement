-- FUGA recrutement : schéma de base
-- Pas de connexion : l'app parle à la base uniquement côté serveur (clé service_role).
-- RLS activé sans politique => rien n'est accessible avec la clé publique.

create extension if not exists pgcrypto;

create table if not exists candidats (
  id uuid primary key default gen_random_uuid(),
  prenom text not null,
  nom text not null,
  telephone text,
  email text,
  restaurant text not null,
  poste text not null check (poste in ('salle', 'cuisine')),
  contrat text not null check (contrat in ('cdi', 'cdd', 'extra')),
  notes text,
  cv_path text,
  -- Étape 5 : validation RH
  refuse boolean not null default false,
  valide_rh_at timestamptz,
  dpae_faite boolean not null default false,
  pieces jsonb not null default '{}'::jsonb,
  est_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- Étape 2 : entretien enregistré + rapport IA
create table if not exists entretiens (
  id uuid primary key default gen_random_uuid(),
  candidat_id uuid not null unique references candidats(id) on delete cascade,
  audio_path text,
  transcription text,
  rapport_ia jsonb,       -- sortie brute du modèle (gardée pour comparer)
  rapport jsonb,          -- version relue / corrigée par le manager
  valide_par text,
  valide_at timestamptz,
  created_at timestamptz not null default now()
);

-- Étapes 2 et 3 : date d'essai + rappel Slack programmé
create table if not exists essais (
  candidat_id uuid primary key references candidats(id) on delete cascade,
  debut_at timestamptz not null,
  slack_message_id text,  -- id renvoyé par chat.scheduleMessage (pour annuler/reprogrammer)
  slack_post_at timestamptz,
  slack_envoye_test_at timestamptz,
  updated_at timestamptz not null default now()
);

-- Étape 4 : débrief après l'essai
create table if not exists debriefs (
  candidat_id uuid primary key references candidats(id) on delete cascade,
  decision boolean not null,
  explication text not null,
  tags text[] not null default '{}',
  date_debut date,
  date_fin date,
  heures_semaine int,
  rempli_par text,
  created_at timestamptz not null default now()
);

-- Historique de la fiche (qui a fait quoi, quand)
create table if not exists historique (
  id uuid primary key default gen_random_uuid(),
  candidat_id uuid not null references candidats(id) on delete cascade,
  role text not null check (role in ('rh', 'terrain', 'systeme')),
  action text not null,
  at timestamptz not null default now()
);
create index if not exists historique_candidat_idx on historique (candidat_id, at);

alter table candidats enable row level security;
alter table entretiens enable row level security;
alter table essais enable row level security;
alter table debriefs enable row level security;
alter table historique enable row level security;

-- Stockage privé pour les CV et les audios (lecture via URL signée)
insert into storage.buckets (id, name, public)
values ('fichiers', 'fichiers', false)
on conflict (id) do nothing;
