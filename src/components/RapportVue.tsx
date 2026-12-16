import type { PointRapport, Rapport } from "@/lib/types";

export const RUBRIQUES: { cle: keyof Rapport; titre: string }[] = [
  { cle: "points_forts", titre: "Points forts" },
  { cle: "vigilance", titre: "Points de vigilance" },
  { cle: "experience", titre: "Expérience" },
  { cle: "disponibilites", titre: "Disponibilités" },
];

export function Point({ p }: { p: PointRapport }) {
  return (
    <li className="flex flex-col gap-1">
      <span>{p.texte}</span>
      {p.alerte ? (
        <span className="text-xs font-semibold text-alerte">{p.alerte}</span>
      ) : p.citation ? (
        <q className="border-l-2 border-zeste pl-2 text-sm italic text-doux">{p.citation}</q>
      ) : (
        <span className="text-xs font-semibold uppercase tracking-wider text-alerte">
          Non mentionné dans l&apos;entretien
        </span>
      )}
    </li>
  );
}

/** Rapport en lecture : chaque affirmation est suivie de la phrase exacte qui la justifie. */
export function RapportVue({ rapport }: { rapport: Rapport }) {
  return (
    <div className="flex flex-col gap-4">
      {RUBRIQUES.map(({ cle, titre }) => (
        <div key={cle}>
          <h4 className="text-sm font-semibold uppercase tracking-wider text-olive">{titre}</h4>
          <ul className="mt-1.5 flex flex-col gap-2.5">
            {rapport[cle].length === 0 ? (
              <li className="text-sm text-doux">Rien de notable.</li>
            ) : (
              rapport[cle].map((p, i) => <Point key={i} p={p} />)
            )}
          </ul>
        </div>
      ))}
    </div>
  );
}
