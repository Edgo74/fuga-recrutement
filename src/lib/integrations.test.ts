import { describe, expect, it } from "vitest";
import { debrief, dossier, essai } from "../../test/fixtures";
import { creneauSkello, fichePayfit, IDCC_HCR, PIECES } from "./integrations";

describe("creneauSkello : le créneau d'essai envoyé au planning", () => {
  it("pas d'essai, pas de créneau", () => {
    expect(creneauSkello(dossier())).toBeNull();
  });

  it("créneau invité de 4 h, équipe selon le poste", () => {
    const c = creneauSkello(dossier({ essai: essai("2026-12-15T09:00:00Z") }));
    expect(c).toEqual({
      endpoint: "POST /shifts",
      shift: {
        establishment: "Fougue",
        team: "Salle",
        starts_at: "2026-12-15T09:00:00.000Z",
        ends_at: "2026-12-15T13:00:00.000Z",
        label: "Journée d'essai",
        guest: { first_name: "Inès", last_name: "Martin", phone: "06 00 00 00 00" },
        note: "Essai non rémunéré, pas encore salarié : créneau invité.",
      },
    });
  });

  it("un commis de cuisine va dans l'équipe Cuisine", () => {
    const c = creneauSkello(dossier({ poste: "cuisine", essai: essai("2026-12-15T09:00:00Z") }));
    expect(c?.shift.team).toBe("Cuisine");
  });
});

describe("fichePayfit : la fiche salarié préparée pour la paie", () => {
  it("pas de débrief : pas de fiche", () => {
    expect(fichePayfit(dossier())).toBeNull();
  });

  it("débrief négatif : pas de fiche", () => {
    expect(fichePayfit(dossier({ debrief: debrief({ decision: false }) }))).toBeNull();
  });

  it("débrief positif : fiche complète, données sensibles laissées au salarié", () => {
    const f = fichePayfit(dossier({ debrief: debrief({ date_fin: "2027-03-31", heures_semaine: 39 }) }));
    expect(f).toEqual({
      endpoint: "POST /employees",
      employee: {
        first_name: "Inès",
        last_name: "Martin",
        email: "ines@example.com",
        phone: "06 00 00 00 00",
        birth_date: "à compléter par le salarié",
        social_security_number: "à compléter par le salarié",
        iban: "à compléter par le salarié",
      },
      contract: {
        type: "CDI",
        job_title: "Employé·e de salle",
        establishment: "Fougue",
        start_date: "2027-01-04",
        end_date: "2027-03-31",
        weekly_hours: 39,
        collective_agreement_idcc: "1979",
      },
      onboarding: { send_invitation: true },
    });
  });

  it.each([
    ["cdi", "CDI"],
    ["cdd", "CDD"],
    ["extra", "CDD d'usage"], // les extras HCR sont en CDD d'usage
  ] as const)("contrat %s → %s", (contrat, attendu) => {
    expect(fichePayfit(dossier({ contrat, debrief: debrief() }))?.contract.type).toBe(attendu);
  });

  it("poste cuisine → employé·e de cuisine", () => {
    expect(fichePayfit(dossier({ poste: "cuisine", debrief: debrief() }))?.contract.job_title).toBe(
      "Employé·e de cuisine",
    );
  });
});

describe("constantes métier", () => {
  it("convention HCR = IDCC 1979", () => expect(IDCC_HCR).toBe("1979"));
  it("6 pièces d'embauche, clés uniques", () => {
    const cles = PIECES.map((p) => p.cle);
    expect(cles).toEqual(["identite", "secu", "rib", "domicile", "mutuelle", "navigo"]);
  });
});
