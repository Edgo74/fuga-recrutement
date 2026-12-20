"use client";

import { useState, useTransition } from "react";
import { fixerEssai, testerRappel } from "@/app/actions";
import { Bouton, classeInput } from "./ui";

function valeurLocale(iso?: string) {
  const d = iso ? new Date(iso) : new Date(Date.now() + 24 * 3600 * 1000);
  if (!iso) d.setHours(10, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Fixer (ou déplacer) la date d'essai. Le rappel Slack est reprogrammé à chaque changement. */
export function FormEssai({ candidatId, actuel }: { candidatId: string; actuel?: string }) {
  const [valeur, setValeur] = useState(valeurLocale(actuel));
  const [ouvert, setOuvert] = useState(!actuel);
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState("");

  if (!ouvert) {
    return (
      <button onClick={() => setOuvert(true)} className="-my-3 self-start py-3 text-sm font-semibold text-olive">
        Déplacer l&apos;essai
      </button>
    );
  }
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-trait bg-carte p-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-semibold">Date et heure d&apos;arrivée à l&apos;essai</span>
        <input type="datetime-local" value={valeur} onChange={(e) => setValeur(e.target.value)} className={classeInput} />
      </label>
      <p className="text-sm text-doux">Un rappel partira dans le canal Slack #essais 2 h avant.</p>
      {erreur && (
        <p role="alert" className="rounded-xl bg-alerte-clair px-3 py-2 text-sm text-alerte">
          {erreur}
        </p>
      )}
      <Bouton
        enCours={enCours}
        onClick={() =>
          demarrer(async () => {
            setErreur("");
            // La valeur est en heure locale du téléphone : on la convertit en instant précis.
            // Le sélecteur de l'iPhone peut laisser le champ vide pendant la saisie : on le dit au lieu de planter.
            const debut = new Date(valeur);
            if (!valeur || Number.isNaN(debut.getTime())) {
              setErreur("Choisis le jour et l'heure de l'essai.");
              return;
            }
            try {
              const r = await fixerEssai(candidatId, debut.toISOString());
              if (r.erreur) setErreur(r.erreur);
              else setOuvert(false);
            } catch {
              setErreur("L'enregistrement n'a pas abouti. Réessaie dans un instant.");
            }
          })
        }
      >
        {enCours ? "Enregistrement…" : actuel ? "Déplacer l'essai" : "Fixer l'essai"}
      </Bouton>
    </div>
  );
}

export function BoutonTestSlack({ candidatId }: { candidatId: string }) {
  const [enCours, demarrer] = useTransition();
  const [message, setMessage] = useState("");
  return (
    <div className="flex flex-col gap-1">
      <button
        disabled={enCours}
        onClick={() =>
          demarrer(async () => {
            const r = await testerRappel(candidatId);
            setMessage(r.erreur ?? "Envoyé dans #essais.");
          })
        }
        className="inline-flex min-h-11 items-center self-start rounded-full border border-olive/30 px-4 text-sm font-semibold text-olive disabled:opacity-60"
      >
        {enCours ? "Envoi…" : "Envoyer le rappel maintenant (test)"}
      </button>
      {message && <span className="text-xs text-doux" aria-live="polite">{message}</span>}
    </div>
  );
}
