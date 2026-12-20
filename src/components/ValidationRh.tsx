"use client";

import { useState, useTransition } from "react";
import { majPieces, marquerDpae, validerEmbauche } from "@/app/actions";
import { PIECES } from "@/lib/integrations";
import { Bouton } from "./ui";

/** Étape 5 côté RH : pièces à réunir, validation, puis DPAE. */
export function ValidationRh({
  candidatId,
  pieces: initiales,
  valide,
  dpaeFaite,
  dateDebut,
}: {
  candidatId: string;
  pieces: Record<string, boolean>;
  valide: boolean;
  dpaeFaite: boolean;
  dateDebut: string | null;
}) {
  const [pieces, setPieces] = useState(initiales);
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState("");
  const recues = PIECES.filter((p) => pieces[p.cle]).length;

  const cocher = (cle: string) => {
    const suite = { ...pieces, [cle]: !pieces[cle] };
    setPieces(suite);
    demarrer(async () => {
      const r = await majPieces(candidatId, suite);
      if (r.erreur) setErreur(r.erreur);
    });
  };
  const lancer = (f: () => Promise<{ erreur?: string }>) =>
    demarrer(async () => {
      setErreur("");
      const r = await f();
      if (r.erreur) setErreur(r.erreur);
    });

  const debut = dateDebut
    ? new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date(dateDebut))
    : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="rounded-2xl border border-trait bg-carte p-4">
        <div className="flex items-baseline justify-between">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-olive">Pièces à réunir</h4>
          <span className="text-sm tabular-nums text-doux">
            {recues}/{PIECES.length}
          </span>
        </div>
        <ul className="mt-2 flex flex-col">
          {PIECES.map((p) => (
            <li key={p.cle}>
              <label className="flex cursor-pointer items-start gap-3 py-2.5">
                <input
                  type="checkbox"
                  checked={!!pieces[p.cle]}
                  onChange={() => cocher(p.cle)}
                  className="mt-0.5 size-5 shrink-0 accent-olive"
                />
                <span className={pieces[p.cle] ? "text-doux line-through" : ""}>{p.label}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>

      {!valide ? (
        <Bouton enCours={enCours} onClick={() => lancer(() => validerEmbauche(candidatId))}>
          Valider l&apos;embauche
        </Bouton>
      ) : !dpaeFaite ? (
        <div className="flex flex-col gap-3 rounded-2xl border border-alerte bg-alerte-clair p-4">
          <p className="font-semibold text-alerte">DPAE à faire avant la première heure de travail</p>
          <p className="text-sm">
            Déclaration préalable à l&apos;embauche sur net-entreprises.fr, au plus tôt 8 jours avant
            {debut ? <> l&apos;arrivée, prévue le <strong>{debut}</strong></> : " l'arrivée"}. Sans elle, c&apos;est du
            travail dissimulé.
          </p>
          <Bouton enCours={enCours} onClick={() => lancer(() => marquerDpae(candidatId))}>
            DPAE faite
          </Bouton>
        </div>
      ) : (
        <p className="rounded-2xl bg-ok-clair p-4 font-semibold text-ok">
          {recues === PIECES.length
            ? "Dossier complet : DPAE faite, fiche prête pour Payfit."
            : `DPAE faite, fiche prête pour Payfit. Encore ${PIECES.length - recues} pièce${PIECES.length - recues > 1 ? "s" : ""} à récupérer.`}
        </p>
      )}
      {erreur && (
        <p role="alert" className="rounded-xl bg-alerte-clair px-3 py-2 text-sm text-alerte">
          {erreur}
        </p>
      )}
    </div>
  );
}
