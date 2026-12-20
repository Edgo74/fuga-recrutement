"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { BUCKET, db } from "@/lib/supabase";
import { journaliser, lireDossier } from "@/lib/data";
import { genererRapport, transcrire } from "@/lib/ia";
import { annuler, envoyerMaintenant, messageRappel, programmer } from "@/lib/slack";
import { formatJourHeure } from "@/lib/etapes";
import { PIECES } from "@/lib/integrations";
import { LIBELLE_CONTRAT, LIBELLE_POSTE, type Contrat, type Poste, type Rapport, type Role } from "@/lib/types";

export async function changerRole(role: Role) {
  (await cookies()).set("role", role, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export type EtatFormulaire = { erreur?: string };

function texte(f: FormData, k: string) {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
}

const EXTENSIONS_CV = ["pdf", "jpg", "jpeg", "png", "heic", "webp"];

// Étape 1 — la RH crée la fiche
export async function creerCandidat(_: EtatFormulaire, f: FormData): Promise<EtatFormulaire> {
  const prenom = texte(f, "prenom");
  const nom = texte(f, "nom");
  const restaurant = texte(f, "restaurant");
  const poste = texte(f, "poste") as Poste;
  const contrat = texte(f, "contrat") as Contrat;
  if (!prenom || !nom) return { erreur: "Le prénom et le nom sont obligatoires." };
  if (!restaurant) return { erreur: "Choisis le restaurant." };
  if (!["salle", "cuisine"].includes(poste)) return { erreur: "Choisis le poste : salle ou cuisine." };
  if (!["cdi", "cdd", "extra"].includes(contrat)) return { erreur: "Choisis le type de contrat." };

  // Le CV est contrôlé AVANT de créer la fiche : sinon une erreur laisserait une fiche orpheline.
  const cv = f.get("cv");
  const avecCv = cv instanceof File && cv.size > 0;
  const ext = avecCv ? cv.name.split(".").pop()?.toLowerCase() ?? "" : "";
  if (avecCv) {
    if (cv.size > 4 * 1024 * 1024) return { erreur: "Le CV dépasse 4 Mo." };
    if (!EXTENSIONS_CV.includes(ext)) return { erreur: "Le CV doit être un PDF ou une photo (jpg, png, heic)." };
  }

  const { data, error } = await db()
    .from("candidats")
    .insert({
      prenom,
      nom,
      restaurant,
      poste,
      contrat,
      telephone: texte(f, "telephone") || null,
      email: texte(f, "email") || null,
      notes: texte(f, "notes") || null,
    })
    .select("id")
    .single();
  if (error || !data) return { erreur: "Enregistrement impossible, réessaie." };

  if (avecCv) {
    const path = `cv/${data.id}.${ext}`;
    const up = await db().storage.from(BUCKET).upload(path, cv, { contentType: cv.type, upsert: true });
    if (!up.error) await db().from("candidats").update({ cv_path: path }).eq("id", data.id);
  }

  await journaliser(data.id, "rh", "Fiche créée");
  revalidatePath("/");
  redirect(`/candidats/${data.id}`);
}

// Adresse publique de l'app : celle fixée par Vercel en prod, sinon l'hôte local (dev).
// On ne fait pas confiance aux en-têtes de la requête, que l'appelant peut forger.
async function origine() {
  const prod = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (prod) return `https://${prod}`;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

type Resultat = { erreur?: string };

const AUDIO_DEMO = "/demo/entretien-demo.mp3";

// Étape 2 — l'audio part directement du téléphone vers le stockage (pas de limite de taille Vercel)
export async function preparerEnvoiAudio(candidatId: string, extension: string) {
  const ext = extension.replace(/[^a-z0-9]/gi, "").slice(0, 5) || "webm";
  const path = `audio/${candidatId}-${Date.now()}.${ext}`;
  const { data, error } = await db().storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { erreur: "Envoi impossible, réessaie." };
  return { path, url: data.signedUrl };
}

export async function analyserEntretien(candidatId: string, audioPath: string): Promise<Resultat> {
  const d = await lireDossier(candidatId);
  if (!d) return { erreur: "Candidat introuvable." };

  let audio: Blob;
  if (audioPath === AUDIO_DEMO) {
    const r = await fetch(`${await origine()}${AUDIO_DEMO}`);
    if (!r.ok) return { erreur: "Audio de démo introuvable." };
    audio = await r.blob();
  } else {
    // Seul un audio envoyé pour CE candidat peut être lu (voir preparerEnvoiAudio).
    if (!audioPath.startsWith(`audio/${candidatId}-`) || audioPath.includes("..")) {
      return { erreur: "Audio introuvable dans le stockage." };
    }
    const { data, error } = await db().storage.from(BUCKET).download(audioPath);
    if (error || !data) return { erreur: "Audio introuvable dans le stockage." };
    audio = data;
  }

  let transcription: string;
  let rapport: Rapport;
  try {
    transcription = await transcrire(audio, audioPath.split("/").pop() ?? "entretien.webm");
    if (transcription.length < 40) return { erreur: "L'audio est trop court ou inaudible. Réenregistre l'entretien." };
    const contexte = `${LIBELLE_POSTE[d.poste]}, ${LIBELLE_CONTRAT[d.contrat]}, restaurant ${d.restaurant}`;
    rapport = await genererRapport(transcription, contexte);
  } catch (e) {
    console.error(e);
    return { erreur: "L'analyse a échoué. Réessaie dans un instant." };
  }

  const { error } = await db()
    .from("entretiens")
    .upsert(
      { candidat_id: candidatId, audio_path: audioPath, transcription, rapport_ia: rapport, rapport, valide_at: null, valide_par: null },
      { onConflict: "candidat_id" },
    );
  if (error) return { erreur: "Enregistrement du rapport impossible." };
  await journaliser(candidatId, "terrain", "Entretien enregistré, rapport IA généré");
  revalidatePath(`/candidats/${candidatId}`);
  return {};
}

export async function validerRapport(candidatId: string, rapport: Rapport): Promise<Resultat> {
  const { error } = await db()
    .from("entretiens")
    .update({ rapport, valide_at: new Date().toISOString(), valide_par: "terrain" })
    .eq("candidat_id", candidatId);
  if (error) return { erreur: "Validation impossible." };
  await journaliser(candidatId, "terrain", "Rapport IA relu et validé");
  revalidatePath(`/candidats/${candidatId}`);
  return {};
}

// Étapes 2 et 3 — date d'essai + rappel Slack programmé 2 h avant
export async function fixerEssai(candidatId: string, debutIso: string): Promise<Resultat> {
  const debut = new Date(debutIso);
  if (Number.isNaN(debut.getTime())) return { erreur: "Date invalide." };
  if (debut.getTime() < Date.now()) return { erreur: "Choisis une date à venir." };
  const d = await lireDossier(candidatId);
  if (!d) return { erreur: "Candidat introuvable." };

  if (d.essai?.slack_message_id) await annuler(d.essai.slack_message_id);

  const msg = messageRappel(d, debut, `${await origine()}/candidats/${candidatId}`);
  const envoiA = new Date(debut.getTime() - 2 * 3600 * 1000);
  let slackId: string | null = null;
  let note: string;
  try {
    // Slack refuse une heure d'envoi passée ou trop proche : dans ce cas on prévient tout de suite.
    if (envoiA.getTime() - Date.now() > 60 * 1000) {
      slackId = await programmer(msg, envoiA);
      note = "Rappel Slack programmé (2 h avant)";
    } else {
      await envoyerMaintenant(msg);
      note = "Essai dans moins de 2 h : rappel Slack envoyé tout de suite";
    }
  } catch (e) {
    console.error(e);
    note = "Rappel Slack non programmé (erreur Slack)";
  }

  const { error } = await db().from("essais").upsert(
    {
      candidat_id: candidatId,
      debut_at: debut.toISOString(),
      slack_message_id: slackId,
      slack_post_at: slackId ? envoiA.toISOString() : null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "candidat_id" },
  );
  if (error) return { erreur: "Enregistrement de l'essai impossible." };
  await journaliser(candidatId, "terrain", `${d.essai ? "Essai déplacé" : "Essai fixé"} : ${formatJourHeure(debut)}`);
  await journaliser(candidatId, "systeme", note);
  revalidatePath(`/candidats/${candidatId}`);
  revalidatePath("/");
  return {};
}

export async function testerRappel(candidatId: string): Promise<Resultat> {
  const d = await lireDossier(candidatId);
  if (!d?.essai) return { erreur: "Pas d'essai fixé." };
  try {
    await envoyerMaintenant(messageRappel(d, new Date(d.essai.debut_at), `${await origine()}/candidats/${candidatId}`));
  } catch (e) {
    console.error(e);
    return { erreur: "Slack a refusé le message. Vérifie le jeton et que le bot est invité dans le canal." };
  }
  await db().from("essais").update({ slack_envoye_test_at: new Date().toISOString() }).eq("candidat_id", candidatId);
  await journaliser(candidatId, "systeme", "Rappel Slack envoyé pour test");
  revalidatePath(`/candidats/${candidatId}`);
  return {};
}

// Étape 4 — débrief après l'essai (champs selon le contrat)
export type DebriefSaisi = {
  decision: boolean;
  explication: string;
  tags: string[];
  date_debut?: string;
  date_fin?: string;
  heures_semaine?: number;
};

export async function enregistrerDebrief(candidatId: string, s: DebriefSaisi): Promise<Resultat> {
  const d = await lireDossier(candidatId);
  if (!d) return { erreur: "Candidat introuvable." };
  if (!d.essai) return { erreur: "Fixe d'abord la date d'essai." };
  if (s.explication.trim().length < 10) return { erreur: "Explique ta décision en une ou deux phrases." };

  const ligne: Record<string, unknown> = {
    candidat_id: candidatId,
    decision: s.decision,
    explication: s.explication.trim(),
    tags: s.tags.slice(0, 8),
    rempli_par: "terrain",
    date_debut: null,
    date_fin: null,
    heures_semaine: null,
  };
  if (s.decision) {
    if (!s.date_debut) return { erreur: "Indique la date de début." };
    ligne.date_debut = s.date_debut;
    if (d.contrat !== "cdi") {
      if (!s.date_fin) return { erreur: "Indique la date de fin du contrat." };
      if (s.date_fin < s.date_debut) return { erreur: "La date de fin est avant la date de début." };
      ligne.date_fin = s.date_fin;
    }
    if (d.contrat === "extra") {
      if (!s.heures_semaine || s.heures_semaine < 1 || s.heures_semaine > 48)
        return { erreur: "Indique les heures disponibles par semaine (1 à 48)." };
      ligne.heures_semaine = s.heures_semaine;
    }
  }

  const { error } = await db().from("debriefs").upsert(ligne, { onConflict: "candidat_id" });
  if (error) return { erreur: "Enregistrement du débrief impossible." };
  await db().from("candidats").update({ refuse: !s.decision }).eq("id", candidatId);
  await journaliser(candidatId, "terrain", `Débrief rempli : ${s.decision ? "oui" : "non"}`);

  // Refus avant l'heure du rappel : on retire le message programmé, sinon #essais annoncerait un essai annulé.
  const postAt = d.essai.slack_post_at ? new Date(d.essai.slack_post_at).getTime() : 0;
  if (!s.decision && d.essai.slack_message_id && postAt > Date.now()) {
    await annuler(d.essai.slack_message_id);
    await db().from("essais").update({ slack_message_id: null, slack_post_at: null }).eq("candidat_id", candidatId);
    await journaliser(candidatId, "systeme", "Rappel Slack annulé (candidat non retenu)");
  }
  revalidatePath(`/candidats/${candidatId}`);
  revalidatePath("/");
  return {};
}

// Étape 5 — la RH valide, coche les pièces, puis déclare la DPAE
export async function majPieces(candidatId: string, pieces: Record<string, boolean>): Promise<Resultat> {
  // On ne garde que les pièces connues, en booléens.
  const propres = Object.fromEntries(PIECES.map((p) => [p.cle, pieces[p.cle] === true]));
  const { error } = await db().from("candidats").update({ pieces: propres }).eq("id", candidatId);
  if (error) return { erreur: "Enregistrement impossible." };
  revalidatePath(`/candidats/${candidatId}`);
  return {};
}

export async function validerEmbauche(candidatId: string): Promise<Resultat> {
  const d = await lireDossier(candidatId);
  if (!d?.debrief?.decision) return { erreur: "Le débrief doit être positif." };
  const { error } = await db().from("candidats").update({ valide_rh_at: new Date().toISOString() }).eq("id", candidatId);
  if (error) return { erreur: "Validation impossible." };
  await journaliser(candidatId, "rh", "Embauche validée, fiche Payfit préparée");
  revalidatePath(`/candidats/${candidatId}`);
  revalidatePath("/");
  return {};
}

export async function marquerDpae(candidatId: string): Promise<Resultat> {
  const d = await lireDossier(candidatId);
  if (!d?.valide_rh_at) return { erreur: "Valide d'abord l'embauche." };
  const { error } = await db().from("candidats").update({ dpae_faite: true }).eq("id", candidatId);
  if (error) return { erreur: "Enregistrement impossible." };
  await journaliser(candidatId, "rh", "DPAE déclarée");
  revalidatePath(`/candidats/${candidatId}`);
  revalidatePath("/");
  return {};
}
