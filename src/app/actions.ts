"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { BUCKET, db } from "@/lib/supabase";
import { journaliser } from "@/lib/data";
import type { Contrat, Poste, Role } from "@/lib/types";

export async function changerRole(role: Role) {
  (await cookies()).set("role", role, { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax" });
  revalidatePath("/", "layout");
}

export type EtatFormulaire = { erreur?: string };

function texte(f: FormData, k: string) {
  const v = f.get(k);
  return typeof v === "string" ? v.trim() : "";
}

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

  const cv = f.get("cv");
  if (cv instanceof File && cv.size > 0) {
    if (cv.size > 4 * 1024 * 1024) return { erreur: "Le CV dépasse 4 Mo." };
    const ext = cv.name.split(".").pop()?.toLowerCase() || "pdf";
    const path = `cv/${data.id}.${ext}`;
    const up = await db().storage.from(BUCKET).upload(path, cv, { contentType: cv.type, upsert: true });
    if (!up.error) await db().from("candidats").update({ cv_path: path }).eq("id", data.id);
  }

  await journaliser(data.id, "rh", "Fiche créée");
  revalidatePath("/");
  redirect(`/candidats/${data.id}`);
}
