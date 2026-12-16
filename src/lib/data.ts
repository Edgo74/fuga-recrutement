import "server-only";
import { cookies } from "next/headers";
import { BUCKET, db } from "./supabase";
import type { Dossier, Evenement, Role } from "./types";

const SELECT = "*, entretien:entretiens(*), essai:essais(*), debrief:debriefs(*)";

// Supabase renvoie un objet pour une relation 1-1 déclarée unique, un tableau sinon : on normalise.
function un<T>(v: T | T[] | null | undefined): T | null {
  if (Array.isArray(v)) return v[0] ?? null;
  return v ?? null;
}

function normaliser(row: Record<string, unknown>): Dossier {
  return {
    ...(row as unknown as Dossier),
    entretien: un(row.entretien as Dossier["entretien"]),
    essai: un(row.essai as Dossier["essai"]),
    debrief: un(row.debrief as Dossier["debrief"]),
  };
}

export async function listerDossiers(): Promise<Dossier[]> {
  const { data, error } = await db()
    .from("candidats")
    .select(SELECT)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []).map(normaliser);
}

export async function lireDossier(id: string): Promise<Dossier | null> {
  const { data, error } = await db().from("candidats").select(SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? normaliser(data) : null;
}

export async function lireHistorique(id: string): Promise<Evenement[]> {
  const { data, error } = await db()
    .from("historique")
    .select("*")
    .eq("candidat_id", id)
    .order("at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function urlSignee(path: string | null) {
  if (!path) return null;
  // Fichiers de démo livrés avec l'app (public/demo/...)
  if (path.startsWith("/")) return path;
  const { data } = await db().storage.from(BUCKET).createSignedUrl(path, 60 * 60);
  return data?.signedUrl ?? null;
}

export async function roleCourant(): Promise<Role> {
  const r = (await cookies()).get("role")?.value;
  return r === "terrain" ? "terrain" : "rh";
}

export async function journaliser(candidat_id: string, role: Evenement["role"], action: string) {
  await db().from("historique").insert({ candidat_id, role, action });
}
