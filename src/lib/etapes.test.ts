import { describe, expect, it } from "vitest";
import { debrief, dossier, entretien, essai } from "../../test/fixtures";
import { etatEtape, formatHeure, formatJour, formatJourHeure, prochaineAction } from "./etapes";

const MAINTENANT = new Date("2026-12-14T12:00:00Z");
const DEMAIN_10H = "2026-12-15T09:00:00Z"; // 10h00 à Paris (UTC+1 en hiver)
const HIER = "2026-12-13T09:00:00Z";

describe("prochaineAction : le dossier avance étape par étape", () => {
  it("refusé : plus rien à faire, quel que soit l'état", () => {
    expect(prochaineAction(dossier({ refuse: true, entretien: entretien() }), MAINTENANT)).toEqual({
      etape: 6, libelle: "Non retenu", qui: null, ton: "refuse",
    });
  });

  it("sans entretien : le terrain enregistre l'entretien", () => {
    expect(prochaineAction(dossier(), MAINTENANT)).toEqual({
      etape: 2, libelle: "Enregistrer l'entretien", qui: "terrain", ton: "action",
    });
  });

  it("entretien sans rapport IA (transcription en cours) : toujours à enregistrer", () => {
    const d = dossier({ entretien: entretien({ rapport_ia: null }) });
    expect(prochaineAction(d, MAINTENANT).libelle).toBe("Enregistrer l'entretien");
  });

  it("rapport IA pas encore relu : le terrain relit", () => {
    const d = dossier({ entretien: entretien({ valide_at: null }) });
    expect(prochaineAction(d, MAINTENANT)).toEqual({
      etape: 2, libelle: "Relire le rapport IA", qui: "terrain", ton: "action",
    });
  });

  it("rapport relu, pas d'essai : le terrain fixe la date", () => {
    expect(prochaineAction(dossier({ entretien: entretien() }), MAINTENANT)).toEqual({
      etape: 2, libelle: "Fixer la date d'essai", qui: "terrain", ton: "action",
    });
  });

  it("essai à venir : personne n'agit, on affiche la date à l'heure de Paris", () => {
    const d = dossier({ entretien: entretien(), essai: essai(DEMAIN_10H) });
    expect(prochaineAction(d, MAINTENANT)).toEqual({
      etape: 3, libelle: "Essai mar. 15 déc. à 10h00", qui: null, ton: "attente",
    });
  });

  it("essai qui commence pile maintenant : le débrief est ouvert", () => {
    const d = dossier({ entretien: entretien(), essai: essai(MAINTENANT.toISOString()) });
    expect(prochaineAction(d, MAINTENANT).etape).toBe(4);
  });

  it("essai passé sans débrief : le terrain remplit le débrief", () => {
    const d = dossier({ entretien: entretien(), essai: essai(HIER) });
    expect(prochaineAction(d, MAINTENANT)).toEqual({
      etape: 4, libelle: "Remplir le débrief", qui: "terrain", ton: "action",
    });
  });

  it("débrief rempli : la RH valide l'embauche", () => {
    const d = dossier({ entretien: entretien(), essai: essai(HIER), debrief: debrief() });
    expect(prochaineAction(d, MAINTENANT)).toEqual({
      etape: 5, libelle: "Valider l'embauche", qui: "rh", ton: "action",
    });
  });

  it("embauche validée : la RH fait la DPAE", () => {
    const d = dossier({ entretien: entretien(), essai: essai(HIER), debrief: debrief(), valide_rh_at: HIER });
    expect(prochaineAction(d, MAINTENANT)).toEqual({
      etape: 5, libelle: "Faire la DPAE", qui: "rh", ton: "action",
    });
  });

  it("DPAE faite : dossier prêt pour Payfit", () => {
    const d = dossier({
      entretien: entretien(), essai: essai(HIER), debrief: debrief(), valide_rh_at: HIER, dpae_faite: true,
    });
    expect(prochaineAction(d, MAINTENANT)).toEqual({
      etape: 6, libelle: "Dossier prêt pour Payfit", qui: null, ton: "fini",
    });
  });

  it("sans date passée en paramètre, compare à l'heure réelle", () => {
    const loin = dossier({ entretien: entretien(), essai: essai("2099-01-01T09:00:00Z") });
    expect(prochaineAction(loin).etape).toBe(3);
  });
});

describe("etatEtape : la frise des 5 étapes", () => {
  const etats = (d: Parameters<typeof etatEtape>[1]) => [1, 2, 3, 4, 5].map((n) => etatEtape(n, d));

  it("début : fiche faite, entretien en cours, le reste à venir", () => {
    expect(etats(dossier())).toEqual(["fait", "en_cours", "a_venir", "a_venir", "a_venir"]);
  });

  it("débrief à remplir : étapes 1 à 3 faites", () => {
    const d = dossier({ entretien: entretien(), essai: essai(HIER) });
    expect(etats(d)).toEqual(["fait", "fait", "fait", "en_cours", "a_venir"]);
  });

  it("dossier terminé : tout est fait", () => {
    const d = dossier({
      entretien: entretien(), essai: essai(HIER), debrief: debrief(), valide_rh_at: HIER, dpae_faite: true,
    });
    expect(etats(d)).toEqual(["fait", "fait", "fait", "fait", "fait"]);
  });

  it("refusé : 1 à 4 faites, la validation RH n'aura jamais lieu", () => {
    const d = dossier({ refuse: true, entretien: entretien(), essai: essai(HIER) });
    expect(etats(d)).toEqual(["fait", "fait", "fait", "fait", "a_venir"]);
  });
});

describe("formats de date (heure de Paris, pas celle du serveur)", () => {
  const d = new Date("2026-07-14T19:30:00Z"); // été : UTC+2
  it("heure avec un h", () => expect(formatHeure(d)).toBe("21h30"));
  it("jour court", () => expect(formatJour(d)).toBe("mar. 14 juil."));
  it("jour et heure", () => expect(formatJourHeure(d)).toBe("mar. 14 juil. à 21h30"));
});
