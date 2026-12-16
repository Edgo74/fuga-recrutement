export type Role = "rh" | "terrain";
export type Poste = "salle" | "cuisine";
export type Contrat = "cdi" | "cdd" | "extra";

/** Un point du rapport : ce que l'IA affirme + la phrase exacte de l'entretien qui le prouve. */
export type PointRapport = { texte: string; citation: string | null; alerte?: string };

export type Rapport = {
  points_forts: PointRapport[];
  vigilance: PointRapport[];
  experience: PointRapport[];
  disponibilites: PointRapport[];
};

export type Candidat = {
  id: string;
  prenom: string;
  nom: string;
  telephone: string | null;
  email: string | null;
  restaurant: string;
  poste: Poste;
  contrat: Contrat;
  notes: string | null;
  cv_path: string | null;
  refuse: boolean;
  valide_rh_at: string | null;
  dpae_faite: boolean;
  pieces: Record<string, boolean>;
  est_demo: boolean;
  created_at: string;
};

export type Entretien = {
  id: string;
  candidat_id: string;
  audio_path: string | null;
  transcription: string | null;
  rapport_ia: Rapport | null;
  rapport: Rapport | null;
  valide_par: string | null;
  valide_at: string | null;
  created_at: string;
};

export type Essai = {
  candidat_id: string;
  debut_at: string;
  slack_message_id: string | null;
  slack_post_at: string | null;
  slack_envoye_test_at: string | null;
};

export type Debrief = {
  candidat_id: string;
  decision: boolean;
  explication: string;
  tags: string[];
  date_debut: string | null;
  date_fin: string | null;
  heures_semaine: number | null;
  rempli_par: string | null;
  created_at: string;
};

export type Evenement = {
  id: string;
  candidat_id: string;
  role: "rh" | "terrain" | "systeme";
  action: string;
  at: string;
};

export type Dossier = Candidat & {
  entretien: Entretien | null;
  essai: Essai | null;
  debrief: Debrief | null;
};

export const RESTAURANTS = [
  "Laïa Monceau",
  "Riviera Fuga",
  "Fuga R",
  "Fougue",
  "Francette",
] as const;

export const LIBELLE_CONTRAT: Record<Contrat, string> = {
  cdi: "CDI",
  cdd: "CDD",
  extra: "Extra",
};

export const LIBELLE_POSTE: Record<Poste, string> = {
  salle: "Salle",
  cuisine: "Cuisine",
};
