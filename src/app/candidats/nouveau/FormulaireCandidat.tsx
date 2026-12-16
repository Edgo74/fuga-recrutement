"use client";

import { useActionState } from "react";
import { creerCandidat, type EtatFormulaire } from "@/app/actions";
import { RESTAURANTS } from "@/lib/types";
import { Bouton, Champ, Choix, classeInput } from "@/components/ui";

export function FormulaireCandidat() {
  const [etat, action, enCours] = useActionState<EtatFormulaire, FormData>(creerCandidat, {});
  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid grid-cols-2 gap-3">
        <Champ label="Prénom">
          <input name="prenom" required autoComplete="off" className={classeInput} />
        </Champ>
        <Champ label="Nom">
          <input name="nom" required autoComplete="off" className={classeInput} />
        </Champ>
      </div>

      <Choix
        name="poste"
        legende="Poste"
        options={[
          { valeur: "salle", label: "Salle" },
          { valeur: "cuisine", label: "Cuisine" },
        ]}
      />

      <Choix
        name="contrat"
        legende="Contrat"
        options={[
          { valeur: "cdi", label: "CDI" },
          { valeur: "cdd", label: "CDD" },
          { valeur: "extra", label: "Extra" },
        ]}
      />

      <Champ label="Restaurant">
        <select name="restaurant" required defaultValue="" className={classeInput}>
          <option value="" disabled>
            Choisir…
          </option>
          {RESTAURANTS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </Champ>

      <Champ label="CV" aide="PDF ou photo, 4 Mo max.">
        <input
          name="cv"
          type="file"
          accept="application/pdf,image/*"
          className="text-sm file:mr-3 file:rounded-full file:border-0 file:bg-olive-clair file:px-4 file:py-2 file:font-semibold file:text-olive"
        />
      </Champ>

      <div className="grid grid-cols-2 gap-3">
        <Champ label="Téléphone">
          <input name="telephone" type="tel" inputMode="tel" className={classeInput} />
        </Champ>
        <Champ label="Email">
          <input name="email" type="email" inputMode="email" className={classeInput} />
        </Champ>
      </div>

      <Champ label="Notes pour le terrain" aide="Ce que le manager doit savoir avant l'entretien.">
        <textarea name="notes" rows={3} className={classeInput} />
      </Champ>

      {etat.erreur && (
        <p role="alert" className="rounded-xl bg-alerte-clair px-3 py-2 text-sm text-alerte">
          {etat.erreur}
        </p>
      )}

      <Bouton type="submit" enCours={enCours}>
        {enCours ? "Création…" : "Créer la fiche"}
      </Bouton>
    </form>
  );
}
