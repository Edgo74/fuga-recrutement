import type { Dossier, Role } from "./types";

export type EtatEtape = "fait" | "en_cours" | "a_venir";

export const ETAPES = [
  { n: 1, titre: "Fiche candidat", qui: "rh" },
  { n: 2, titre: "Entretien et rapport", qui: "terrain" },
  { n: 3, titre: "Rappel avant l'essai", qui: "systeme" },
  { n: 4, titre: "Débrief de l'essai", qui: "terrain" },
  { n: 5, titre: "Validation RH", qui: "rh" },
] as const;

/** Ce qui doit se passer maintenant sur ce dossier, et qui doit le faire. */
export type Prochaine = {
  etape: 1 | 2 | 3 | 4 | 5 | 6; // 6 = terminé
  libelle: string;
  qui: Role | null; // null = personne n'a d'action (on attend une date)
  ton: "action" | "attente" | "fini" | "refuse";
};

export function prochaineAction(d: Dossier, maintenant = new Date()): Prochaine {
  if (d.refuse) return { etape: 6, libelle: "Non retenu", qui: null, ton: "refuse" };

  const e = d.entretien;
  if (!e || !e.rapport_ia)
    return { etape: 2, libelle: "Enregistrer l'entretien", qui: "terrain", ton: "action" };
  if (!e.valide_at)
    return { etape: 2, libelle: "Relire le rapport IA", qui: "terrain", ton: "action" };
  if (!d.essai)
    return { etape: 2, libelle: "Fixer la date d'essai", qui: "terrain", ton: "action" };

  const debut = new Date(d.essai.debut_at);
  if (!d.debrief) {
    if (debut > maintenant)
      return { etape: 3, libelle: `Essai ${formatJourHeure(debut)}`, qui: null, ton: "attente" };
    return { etape: 4, libelle: "Remplir le débrief", qui: "terrain", ton: "action" };
  }

  if (!d.valide_rh_at)
    return { etape: 5, libelle: "Valider l'embauche", qui: "rh", ton: "action" };
  if (!d.dpae_faite)
    return { etape: 5, libelle: "Faire la DPAE", qui: "rh", ton: "action" };
  return { etape: 6, libelle: "Dossier prêt pour Payfit", qui: null, ton: "fini" };
}

export function etatEtape(n: number, d: Dossier): EtatEtape {
  const p = prochaineAction(d);
  if (d.refuse) return n <= 4 ? "fait" : "a_venir"; // refus = débrief négatif, pas d'étape 5
  if (p.etape === 6) return "fait";
  if (n < p.etape) return "fait";
  if (n === p.etape) return "en_cours";
  return "a_venir";
}

const jours = new Intl.DateTimeFormat("fr-FR", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "Europe/Paris",
});
const heures = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Paris",
});

export function formatJourHeure(d: Date) {
  return `${jours.format(d)} à ${heures.format(d).replace(":", "h")}`;
}
export function formatHeure(d: Date) {
  return heures.format(d).replace(":", "h");
}
export function formatJour(d: Date) {
  return jours.format(d);
}
