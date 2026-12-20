import type { Dossier, Rapport } from "@/lib/types";

const RAPPORT_VIDE: Rapport = { points_forts: [], vigilance: [], experience: [], disponibilites: [] };

/** Un dossier au tout début (fiche créée, rien d'autre). On surcharge ce qu'il faut par test. */
export function dossier(p: Partial<Dossier> = {}): Dossier {
  return {
    id: "c1",
    prenom: "Inès",
    nom: "Martin",
    telephone: "06 00 00 00 00",
    email: "ines@example.com",
    restaurant: "Fougue",
    poste: "salle",
    contrat: "cdi",
    notes: null,
    cv_path: null,
    refuse: false,
    valide_rh_at: null,
    dpae_faite: false,
    pieces: {},
    est_demo: false,
    created_at: "2026-12-01T09:00:00Z",
    entretien: null,
    essai: null,
    debrief: null,
    ...p,
  };
}

export function entretien(p: Partial<NonNullable<Dossier["entretien"]>> = {}): NonNullable<Dossier["entretien"]> {
  return {
    id: "e1",
    candidat_id: "c1",
    audio_path: null,
    transcription: "…",
    rapport_ia: RAPPORT_VIDE,
    rapport: RAPPORT_VIDE,
    valide_par: "terrain",
    valide_at: "2026-12-02T10:00:00Z",
    created_at: "2026-12-02T09:00:00Z",
    ...p,
  };
}

export function essai(debut_at: string): NonNullable<Dossier["essai"]> {
  return { candidat_id: "c1", debut_at, slack_message_id: null, slack_post_at: null, slack_envoye_test_at: null };
}

export function debrief(p: Partial<NonNullable<Dossier["debrief"]>> = {}): NonNullable<Dossier["debrief"]> {
  return {
    candidat_id: "c1",
    decision: true,
    explication: "Bon service",
    tags: [],
    date_debut: "2027-01-04",
    date_fin: null,
    heures_semaine: 35,
    rempli_par: "terrain",
    created_at: "2026-12-10T18:00:00Z",
    ...p,
  };
}
