import Link from "next/link";
import { listerDossiers, roleCourant } from "@/lib/data";
import { prochaineAction } from "@/lib/etapes";
import { CarteCandidat } from "@/components/CarteCandidat";

export const dynamic = "force-dynamic";

export default async function Accueil() {
  const [role, dossiers] = await Promise.all([roleCourant(), listerDossiers()]);
  const avecAction = dossiers.map((d) => ({ d, p: prochaineAction(d) }));

  const aFaire = avecAction.filter(({ p }) => p.ton === "action" && p.qui === role);
  const enCours = avecAction.filter(
    ({ p }) => !(p.ton === "action" && p.qui === role) && p.etape < 6,
  );
  const termines = avecAction.filter(({ p }) => p.etape === 6);

  return (
    <div className="flex flex-col gap-8">
      <section>
        <p className="text-sm font-medium uppercase tracking-wider text-doux">
          {role === "rh" ? "Côté RH" : "Côté terrain"}
        </p>
        <h1 className="mt-1 text-3xl font-bold">
          {aFaire.length === 0
            ? "Rien à faire pour toi"
            : aFaire.length === 1
              ? "1 chose à faire"
              : `${aFaire.length} choses à faire`}
        </h1>
        <div className="mt-4 flex flex-col gap-2">
          {aFaire.map(({ d }) => (
            <CarteCandidat key={d.id} d={d} role={role} />
          ))}
          {aFaire.length === 0 && (
            <p className="rounded-2xl border border-dashed border-trait p-4 text-doux">
              Tout est à jour. Les nouvelles demandes apparaîtront ici.
            </p>
          )}
        </div>
      </section>

      {role === "rh" && (
        <Link
          href="/candidats/nouveau"
          className="flex items-center justify-center gap-2 rounded-2xl bg-olive px-4 py-4 font-semibold text-white active:opacity-90"
        >
          <span aria-hidden className="text-xl leading-none">+</span> Nouveau candidat
        </Link>
      )}

      {enCours.length > 0 && (
        <section>
          <h2 className="text-lg font-bold">En cours</h2>
          <div className="mt-3 flex flex-col gap-2">
            {enCours.map(({ d }) => (
              <CarteCandidat key={d.id} d={d} role={role} />
            ))}
          </div>
        </section>
      )}

      {termines.length > 0 && (
        <section>
          <h2 className="text-lg font-bold">Terminés</h2>
          <div className="mt-3 flex flex-col gap-2">
            {termines.map(({ d }) => (
              <CarteCandidat key={d.id} d={d} role={role} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
