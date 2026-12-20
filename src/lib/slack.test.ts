import { describe, expect, it } from "vitest";
import { messageRappel } from "./slack";

const INES = {
  prenom: "Inès", nom: "Martin", poste: "salle", contrat: "extra", restaurant: "Fougue", telephone: "06 00 00 00 00",
} as const;
const DEBUT = new Date("2026-12-15T09:00:00Z"); // 10h00 à Paris
const LIEN = "https://fuga-recrutement.vercel.app/candidats/c1";

describe("messageRappel : le message Slack envoyé 2 h avant l'essai", () => {
  it("texte de notification court (aperçu sur le téléphone)", () => {
    expect(messageRappel(INES, DEBUT, LIEN).texte).toBe("Essai dans 2 h : Inès Martin, salle, arrivée 10h00");
  });

  it("bloc principal : restaurant, heure de Paris, poste, contrat, téléphone", () => {
    const { blocks } = messageRappel(INES, DEBUT, LIEN);
    expect(blocks[0]).toEqual({
      type: "section",
      text: {
        type: "mrkdwn",
        text:
          ":alarm_clock: *Essai dans 2 h à Fougue*\n" +
          "*Inès Martin* arrive à *10h00* (mar. 15 déc.)\n" +
          "Poste : Salle · Extra\n" +
          "Tél. : 06 00 00 00 00",
      },
    });
  });

  it("sans téléphone : pas de ligne Tél. vide", () => {
    const { blocks } = messageRappel({ ...INES, telephone: null }, DEBUT, LIEN);
    expect(blocks[0]).toMatchObject({ text: { text: expect.not.stringContaining("Tél.") } });
    expect((blocks[0] as { text: { text: string } }).text.text.endsWith("Poste : Salle · Extra")).toBe(true);
  });

  it("bouton qui ouvre la fiche du candidat", () => {
    expect(messageRappel(INES, DEBUT, LIEN).blocks[1]).toEqual({
      type: "actions",
      elements: [{ type: "button", text: { type: "plain_text", text: "Ouvrir la fiche" }, url: LIEN }],
    });
  });
});
