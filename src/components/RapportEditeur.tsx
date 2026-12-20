"use client";

import { useState, useTransition } from "react";
import { validerRapport } from "@/app/actions";
import type { Rapport } from "@/lib/types";
import { RUBRIQUES } from "./RapportVue";
import { Bouton } from "./ui";

/** Le manager relit le rapport IA : il corrige, supprime ou ajoute, puis valide. Les citations ne se modifient pas. */
export function RapportEditeur({
  candidatId,
  initial,
  transcription,
}: {
  candidatId: string;
  initial: Rapport;
  transcription: string;
}) {
  const [r, setR] = useState<Rapport>(initial);
  const [enCours, demarrer] = useTransition();
  const [erreur, setErreur] = useState("");

  const modifier = (cle: keyof Rapport, i: number, texte: string) =>
    setR((x) => ({ ...x, [cle]: x[cle].map((p, j) => (j === i ? { ...p, texte } : p)) }));
  const supprimer = (cle: keyof Rapport, i: number) =>
    setR((x) => ({ ...x, [cle]: x[cle].filter((_, j) => j !== i) }));
  const ajouter = (cle: keyof Rapport) =>
    setR((x) => ({ ...x, [cle]: [...x[cle], { texte: "", citation: null, alerte: "Ajouté par le manager" }] }));

  const nbAlertes = Object.values(r).flat().filter((p) => p.alerte && p.alerte !== "Ajouté par le manager").length;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl border border-zeste bg-zeste-clair p-4 text-sm">
        <p className="font-semibold">Rapport proposé par l&apos;IA : relis-le avant de valider.</p>
        <p className="mt-1 text-doux">
          Sous chaque point, la phrase exacte du candidat. Corrige ce qui est faux, supprime ce qui est en trop.
          {nbAlertes > 0 && ` ${nbAlertes} point(s) sans preuve à vérifier en priorité.`}
        </p>
      </div>

      {RUBRIQUES.map(({ cle, titre }) => (
        <div key={cle} className="rounded-2xl border border-trait bg-carte p-4">
          <h4 className="text-sm font-semibold uppercase tracking-wider text-olive">{titre}</h4>
          <ul className="mt-2 flex flex-col gap-3">
            {r[cle].map((p, i) => (
              <li key={i} className="flex flex-col gap-1">
                <div className="flex items-start gap-2">
                  <textarea
                    value={p.texte}
                    onChange={(e) => modifier(cle, i, e.target.value)}
                    rows={Math.max(1, Math.ceil(p.texte.length / 38))}
                    aria-label={`${titre}, point ${i + 1}`}
                    className="min-w-0 flex-1 resize-none rounded-lg border border-transparent bg-fond px-2 py-1.5 outline-none focus:border-olive"
                  />
                  <button
                    onClick={() => supprimer(cle, i)}
                    aria-label="Supprimer ce point"
                    className="grid size-9 shrink-0 place-items-center rounded-full text-doux active:bg-alerte-clair"
                  >
                    ×
                  </button>
                </div>
                {p.citation ? (
                  <q className="ml-2 border-l-2 border-zeste pl-2 text-sm italic text-doux">{p.citation}</q>
                ) : (
                  <span className={`ml-2 text-xs font-semibold ${p.alerte === "Ajouté par le manager" ? "text-doux" : "text-alerte"}`}>
                    {p.alerte ?? "Non mentionné dans l'entretien"}
                  </span>
                )}
              </li>
            ))}
          </ul>
          <button onClick={() => ajouter(cle)} className="mt-3 text-sm font-semibold text-olive">
            + Ajouter un point
          </button>
        </div>
      ))}

      <details className="rounded-2xl border border-trait bg-carte p-4 text-sm">
        <summary className="-my-3 cursor-pointer py-3 font-semibold">Transcription complète</summary>
        <p className="mt-3 whitespace-pre-line text-doux">{transcription}</p>
      </details>

      {erreur && (
        <p role="alert" className="rounded-xl bg-alerte-clair px-3 py-2 text-sm text-alerte">
          {erreur}
        </p>
      )}
      <Bouton
        enCours={enCours}
        onClick={() =>
          demarrer(async () => {
            const propre = Object.fromEntries(
              Object.entries(r).map(([k, v]) => [k, v.filter((p) => p.texte.trim())]),
            ) as Rapport;
            const res = await validerRapport(candidatId, propre);
            if (res.erreur) setErreur(res.erreur);
          })
        }
      >
        {enCours ? "Validation…" : "Valider le rapport"}
      </Bouton>
    </div>
  );
}
