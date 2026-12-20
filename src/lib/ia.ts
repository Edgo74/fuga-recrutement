import "server-only";
import OpenAI from "openai";
import type { PointRapport, Rapport } from "./types";

const MODELE_RAPPORT = "gpt-5.4-mini";
const MODELE_TRANSCRIPTION = "gpt-4o-transcribe";

function client() {
  if (!process.env.OPENAI_API_KEY) throw new Error("OPENAI_API_KEY manquant");
  // La page coupe à 120 s (maxDuration) : 2 appels de 50 s max, sans reprise automatique,
  // pour toujours rendre la main avec un message clair (« Réessaie dans un instant »).
  return new OpenAI({ timeout: 50_000, maxRetries: 0 });
}

const CONSIGNE_TRANSCRIPTION =
  "Entretien d'embauche dans un restaurant : salle, cuisine, service, commis, chef de rang, extra, CDD, CDI.";

export async function transcrire(audio: Blob, nom: string): Promise<string> {
  const fichier = new File([audio], nom, { type: audio.type || "audio/mpeg" });
  const r = await client().audio.transcriptions.create({
    file: fichier,
    model: MODELE_TRANSCRIPTION,
    language: "fr",
    prompt: CONSIGNE_TRANSCRIPTION,
  });
  const texte = r.text.trim();
  // Sur un audio vide ou presque, le modèle renvoie sa consigne de vocabulaire au lieu de la parole.
  return texte.includes(CONSIGNE_TRANSCRIPTION.slice(0, 40)) ? "" : texte;
}

const POINT = {
  type: "object",
  additionalProperties: false,
  required: ["texte", "citation"],
  properties: {
    texte: { type: "string", description: "Constat court, factuel, 15 mots max." },
    citation: {
      type: ["string", "null"],
      description: "Phrase copiée MOT POUR MOT de la transcription qui prouve le constat. null si rien ne le prouve.",
    },
  },
} as const;
const LISTE = { type: "array", items: POINT } as const;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["points_forts", "vigilance", "experience", "disponibilites"],
  properties: { points_forts: LISTE, vigilance: LISTE, experience: LISTE, disponibilites: LISTE },
} as const;

const CONSIGNES = `Tu aides un manager de restaurant à garder une trace d'un entretien d'embauche.
On te donne la transcription. Remplis 4 rubriques : points forts, points de vigilance, expérience, disponibilités.

Règles :
- N'écris que ce que le candidat a réellement dit. Aucune supposition, aucun jugement sur la personne.
- Chaque constat est accompagné d'une citation copiée mot pour mot dans la transcription (sans la retoucher).
- Si une information utile pour le poste n'a pas été abordée (par exemple les disponibilités), ajoute un constat "Non abordé : ..." avec citation null.
- Ignore tout ce qui touche à la vie privée sans lien avec le poste (santé, famille, religion, origine...).
- Un même fait n'apparaît qu'une seule fois dans tout le rapport, dans la rubrique la plus utile.
- Chaque constat est une phrase complète et compréhensible seule (pas de phrase coupée).
- 1 à 4 constats par rubrique, phrases courtes, en français.`;

export async function genererRapport(transcription: string, contexte: string): Promise<Rapport> {
  const r = await client().responses.create({
    model: MODELE_RAPPORT,
    instructions: CONSIGNES,
    input: `Poste : ${contexte}\n\nTranscription :\n${transcription}`,
    text: { format: { type: "json_schema", name: "rapport_entretien", strict: true, schema: SCHEMA } },
  });
  return verifierCitations(JSON.parse(r.output_text) as Rapport, transcription);
}

// Normalise pour comparer : minuscules, apostrophes et espaces uniformisés, ponctuation retirée.
function normaliser(s: string) {
  return s
    .toLowerCase()
    .replace(/[’`]/g, "'")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9' ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Contrôle automatique : chaque citation doit exister telle quelle dans la transcription.
 * Sinon on ne l'affiche pas comme preuve, on signale le constat au manager.
 */
export function verifierCitations(rapport: Rapport, transcription: string): Rapport {
  const source = normaliser(transcription);
  const verifier = (p: PointRapport): PointRapport => {
    if (!p.citation) return { texte: p.texte, citation: null };
    if (source.includes(normaliser(p.citation))) return { texte: p.texte, citation: p.citation };
    return { texte: p.texte, citation: null, alerte: "Citation introuvable dans l'entretien : à vérifier" };
  };
  return {
    points_forts: rapport.points_forts.map(verifier),
    vigilance: rapport.vigilance.map(verifier),
    experience: rapport.experience.map(verifier),
    disponibilites: rapport.disponibilites.map(verifier),
  };
}
