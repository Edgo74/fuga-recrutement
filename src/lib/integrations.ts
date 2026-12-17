// Ce que l'app enverrait à Skello et à Payfit. Simulé pour le cas : on construit les données
// exactes, on les affiche, on ne les envoie pas. Formats inspirés des API, pas copiés.
import type { Dossier } from "./types";

export const DUREE_ESSAI_H = 4;
export const IDCC_HCR = "1979"; // convention collective Hôtels, cafés, restaurants

export const PIECES = [
  { cle: "identite", label: "Pièce d'identité (ou titre de séjour autorisant à travailler)" },
  { cle: "secu", label: "Numéro de sécurité sociale" },
  { cle: "rib", label: "RIB" },
  { cle: "domicile", label: "Justificatif de domicile" },
  { cle: "mutuelle", label: "Adhésion à la mutuelle ou justificatif de dispense" },
  { cle: "navigo", label: "Justificatif Navigo (remboursement 50 %)" },
] as const;

export function creneauSkello(d: Dossier) {
  if (!d.essai) return null;
  const debut = new Date(d.essai.debut_at);
  const fin = new Date(debut.getTime() + DUREE_ESSAI_H * 3600 * 1000);
  return {
    endpoint: "POST /shifts",
    shift: {
      establishment: d.restaurant,
      team: d.poste === "salle" ? "Salle" : "Cuisine",
      starts_at: debut.toISOString(),
      ends_at: fin.toISOString(),
      label: "Journée d'essai",
      guest: { first_name: d.prenom, last_name: d.nom, phone: d.telephone },
      note: "Essai non rémunéré, pas encore salarié : créneau invité.",
    },
  };
}

function typeContrat(d: Dossier) {
  if (d.contrat === "cdi") return "CDI";
  if (d.contrat === "cdd") return "CDD";
  return "CDD d'usage"; // les extras en restauration sont embauchés en CDD d'usage
}

export function fichePayfit(d: Dossier) {
  if (!d.debrief?.decision) return null;
  return {
    endpoint: "POST /employees",
    employee: {
      first_name: d.prenom,
      last_name: d.nom,
      email: d.email,
      phone: d.telephone,
      // Payfit invite le salarié à remplir lui-même ces champs (pas de données sensibles dans notre outil)
      birth_date: "à compléter par le salarié",
      social_security_number: "à compléter par le salarié",
      iban: "à compléter par le salarié",
    },
    contract: {
      type: typeContrat(d),
      job_title: d.poste === "salle" ? "Employé·e de salle" : "Employé·e de cuisine",
      establishment: d.restaurant,
      start_date: d.debrief.date_debut,
      end_date: d.debrief.date_fin,
      weekly_hours: d.debrief.heures_semaine,
      collective_agreement_idcc: IDCC_HCR,
    },
    onboarding: { send_invitation: true },
  };
}
