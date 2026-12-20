"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import type { Role } from "@/lib/types";

const ROLES: { id: Role; label: string }[] = [
  { id: "rh", label: "RH" },
  { id: "terrain", label: "Manager / chef" },
];

/** Remplace la connexion pour la démo : on choisit le point de vue. */
export function SelecteurRole({ role }: { role: Role }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  // Le cookie est posé côté téléphone puis la page est rechargée depuis le serveur.
  // Pas d'action serveur : le bouton marche même sur une page ouverte avant une mise en ligne.
  function choisir(id: Role) {
    document.cookie = `role=${id}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    demarrer(() => router.refresh());
  }
  return (
    <div
      role="radiogroup"
      aria-label="Je suis"
      className={`flex rounded-full border border-trait bg-carte p-0.5 text-sm ${enCours ? "opacity-60" : ""}`}
    >
      {ROLES.map((r) => (
        <button
          key={r.id}
          role="radio"
          aria-checked={role === r.id}
          onClick={() => choisir(r.id)}
          className={`min-h-11 min-w-11 whitespace-nowrap rounded-full px-3 font-medium transition-colors min-[360px]:px-3.5 ${
            role === r.id ? "bg-olive text-white" : "text-doux"
          }`}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}
