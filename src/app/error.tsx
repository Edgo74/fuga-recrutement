"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";

// Filet de sécurité : base de données injoignable, coupure réseau... On reste en français,
// on ne montre pas de détail technique, et on propose de réessayer.
export default function Erreur({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  // reset() seul réaffiche la page sans redemander les données au serveur : on rafraîchit aussi.
  const reessayer = () => startTransition(() => { router.refresh(); reset(); });
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-alerte/30 bg-alerte-clair p-5">
      <h1 className="font-titre text-lg font-semibold text-alerte">Le service ne répond pas pour l’instant</h1>
      <p className="mt-2 text-sm text-encre">
        Rien n’est perdu : ce qui était déjà enregistré l’est toujours. Réessaie dans quelques secondes.
      </p>
      <button
        type="button"
        onClick={reessayer}
        className="mt-4 inline-flex min-h-11 items-center rounded-full bg-olive px-5 font-semibold text-white"
      >
        Réessayer
      </button>
    </div>
  );
}
