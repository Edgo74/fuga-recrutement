import Link from "next/link";
import { prochaineAction, type Prochaine } from "@/lib/etapes";
import { LIBELLE_CONTRAT, LIBELLE_POSTE, type Dossier, type Role } from "@/lib/types";

const TONS: Record<Prochaine["ton"], string> = {
  action: "bg-zeste-clair text-encre",
  attente: "bg-olive-clair text-olive",
  fini: "bg-ok-clair text-ok",
  refuse: "bg-alerte-clair text-alerte",
};

export function Pastille({ p, role }: { p: Prochaine; role?: Role }) {
  const pourMoi = p.ton === "action" && role && p.qui === role;
  const autre = p.ton === "action" && role && p.qui !== role;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${TONS[p.ton]}`}
    >
      {pourMoi && <span aria-hidden className="size-1.5 rounded-full bg-zeste" />}
      {p.libelle}
      {autre && <span className="font-normal text-doux">· {p.qui === "rh" ? "RH" : "terrain"}</span>}
    </span>
  );
}

function initiales(d: Dossier) {
  return (d.prenom[0] + d.nom[0]).toUpperCase();
}

export function CarteCandidat({ d, role }: { d: Dossier; role: Role }) {
  const p = prochaineAction(d);
  return (
    <Link
      href={`/candidats/${d.id}`}
      className="flex items-center gap-3 rounded-2xl border border-trait bg-carte p-3 transition-colors active:bg-olive-clair"
    >
      <span
        aria-hidden
        className="grid size-11 shrink-0 place-items-center rounded-full bg-olive-clair font-titre font-bold text-olive"
      >
        {initiales(d)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">
          {d.prenom} {d.nom}
        </span>
        <span className="block truncate text-sm text-doux">
          {LIBELLE_POSTE[d.poste]} · {LIBELLE_CONTRAT[d.contrat]} · {d.restaurant}
        </span>
        <span className="mt-1.5 block">
          <Pastille p={p} role={role} />
        </span>
      </span>
    </Link>
  );
}
