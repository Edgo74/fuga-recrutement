import { describe, expect, it } from "vitest";
import type { Rapport } from "./types";
import { verifierCitations } from "./ia";

const TRANSCRIPTION =
  "Bonjour. J’ai fait deux ans chez Big Mamma, en salle. Je suis dispo le week-end, et le soir aussi !";

function rapport(citation: string | null): Rapport {
  return {
    points_forts: [{ texte: "Expérience en salle", citation }],
    vigilance: [],
    experience: [],
    disponibilites: [],
  };
}

describe("verifierCitations : l'IA ne peut citer que ce qui a été dit", () => {
  it("citation exacte : gardée telle quelle, sans alerte", () => {
    const r = verifierCitations(rapport("deux ans chez Big Mamma"), TRANSCRIPTION);
    expect(r.points_forts[0]).toEqual({ texte: "Expérience en salle", citation: "deux ans chez Big Mamma" });
  });

  it("tolère majuscules, accents, apostrophe typographique et ponctuation", () => {
    const citation = "j'AI FAIT deux ans, chez big   mamma... en SALLE";
    const r = verifierCitations(rapport(citation), TRANSCRIPTION);
    expect(r.points_forts[0]).toEqual({ texte: "Expérience en salle", citation });
  });

  it("tolère un accent en plus ou en moins", () => {
    const r = verifierCitations(rapport("je suis dispo le week-end et le soir aussi"), "Je suis dispo le week-end et le sôir aussi");
    expect(r.points_forts[0].alerte).toBeUndefined();
  });

  it("citation inventée : retirée et signalée au manager", () => {
    const r = verifierCitations(rapport("trois ans chez Big Mamma"), TRANSCRIPTION);
    expect(r.points_forts[0]).toEqual({
      texte: "Expérience en salle",
      citation: null,
      alerte: "Citation introuvable dans l'entretien : à vérifier",
    });
  });

  it("des mots collés ne sont pas confondus (« dispo le » ≠ « disposé »)", () => {
    const r = verifierCitations(rapport("disposé le week-end"), TRANSCRIPTION);
    expect(r.points_forts[0].citation).toBeNull();
  });

  it("trait d'union ou espace : même mot (« week-end » = « week end »)", () => {
    const r = verifierCitations(rapport("dispo le week end"), TRANSCRIPTION);
    expect(r.points_forts[0].alerte).toBeUndefined();
  });

  it("guillemets autour d'une citation en début d'entretien : acceptée", () => {
    const r = verifierCitations(rapport("« Bonjour »"), TRANSCRIPTION);
    expect(r.points_forts[0].citation).toBe("« Bonjour »");
  });

  it("mêmes lettres mais pas les mêmes mots : refusée (« le soira ussi »)", () => {
    const r = verifierCitations(rapport("le soira ussi"), TRANSCRIPTION);
    expect(r.points_forts[0].citation).toBeNull();
  });

  it("pas de citation : rien à vérifier, pas d'alerte", () => {
    const r = verifierCitations(rapport(null), TRANSCRIPTION);
    expect(r.points_forts[0]).toEqual({ texte: "Expérience en salle", citation: null });
  });

  it("citation vide : traitée comme absente", () => {
    const r = verifierCitations(rapport(""), TRANSCRIPTION);
    expect(r.points_forts[0]).toEqual({ texte: "Expérience en salle", citation: null });
  });

  it("vérifie les quatre rubriques, sans en perdre", () => {
    const ok = { texte: "ok", citation: "le soir aussi" };
    const faux = { texte: "faux", citation: "le matin" };
    const r = verifierCitations(
      { points_forts: [ok], vigilance: [faux], experience: [ok, faux], disponibilites: [faux] },
      TRANSCRIPTION,
    );
    expect(r.points_forts.map((p) => p.citation)).toEqual(["le soir aussi"]);
    expect(r.vigilance.map((p) => p.citation)).toEqual([null]);
    expect(r.experience.map((p) => p.citation)).toEqual(["le soir aussi", null]);
    expect(r.disponibilites.map((p) => p.alerte)).toEqual(["Citation introuvable dans l'entretien : à vérifier"]);
  });
});
