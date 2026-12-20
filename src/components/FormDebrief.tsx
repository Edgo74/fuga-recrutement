"use client";

import { useState, useTransition } from "react";
import { enregistrerDebrief } from "@/app/actions";
import type { Contrat } from "@/lib/types";
import { Bouton, classeInput } from "./ui";

const TAGS_OUI = ["Ponctuel·le", "Rapide", "Organisé·e", "Bon contact client", "Esprit d'équipe", "Soigneux·se", "Écoute les consignes"];
const TAGS_NON = ["En retard", "Lent·e au coup de feu", "Hygiène à revoir", "Difficile avec l'équipe", "Ne suit pas les consignes", "Pas à l'aise avec les clients"];

/** Étape 4 : oui/non en un geste, des pastilles à toucher, puis seulement les champs utiles au contrat. */
export function FormDebrief({ candidatId, contrat, prenom }: { candidatId: string; contrat: Contrat; prenom: string }) {
  const [decision, setDecision] = useState<boolean | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [explication, setExplication] = useState("");
  const [debut, setDebut] = useState("");
  const [fin, setFin] = useState("");
  const [heures, setHeures] = useState("");
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();

  const choisir = (v: boolean) => {
    setDecision(v);
    setTags([]);
  };
  const basculer = (t: string) => setTags((x) => (x.includes(t) ? x.filter((y) => y !== t) : [...x, t]));

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-zeste bg-carte p-4">
      <fieldset>
        <legend className="text-sm font-semibold">On garde {prenom} ?</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {[
            { v: true, label: "Oui", actif: "bg-ok text-white border-ok" },
            { v: false, label: "Non", actif: "bg-alerte text-white border-alerte" },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              aria-pressed={decision === o.v}
              onClick={() => choisir(o.v)}
              className={`rounded-xl border px-3 py-4 text-lg font-bold ${decision === o.v ? o.actif : "border-trait bg-carte"}`}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      {decision !== null && (
        <>
          <fieldset>
            <legend className="text-sm font-semibold">{decision ? "Ce qui a plu" : "Ce qui a coincé"}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {(decision ? TAGS_OUI : TAGS_NON).map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={tags.includes(t)}
                  onClick={() => basculer(t)}
                  className={`min-h-11 rounded-full border px-3.5 text-sm font-medium ${
                    tags.includes(t) ? "border-olive bg-olive text-white" : "border-trait bg-carte"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">Un mot de plus ? (facultatif si tu as choisi une pastille)</span>
            <textarea value={explication} onChange={(e) => setExplication(e.target.value)} rows={3} className={classeInput} />
          </label>

          {decision && (
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1.5">
                <span className="text-sm font-semibold">Début</span>
                <input type="date" value={debut} onChange={(e) => setDebut(e.target.value)} className={classeInput} />
              </label>
              {contrat !== "cdi" && (
                <label className="flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Fin</span>
                  <input type="date" value={fin} min={debut} onChange={(e) => setFin(e.target.value)} className={classeInput} />
                </label>
              )}
              {contrat === "extra" && (
                <label className="col-span-2 flex flex-col gap-1.5">
                  <span className="text-sm font-semibold">Heures disponibles par semaine</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={48}
                    value={heures}
                    onChange={(e) => setHeures(e.target.value)}
                    className={classeInput}
                  />
                </label>
              )}
            </div>
          )}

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
                const r = await enregistrerDebrief(candidatId, {
                  decision,
                  explication,
                  tags,
                  date_debut: debut || undefined,
                  date_fin: fin || undefined,
                  heures_semaine: heures ? Number(heures) : undefined,
                });
                if (r.erreur) setErreur(r.erreur);
              })
            }
          >
            {enCours ? "Envoi…" : decision ? "Envoyer à la RH" : "Enregistrer le refus"}
          </Bouton>
        </>
      )}
    </div>
  );
}
