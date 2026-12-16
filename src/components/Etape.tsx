import type { ReactNode } from "react";
import type { EtatEtape } from "@/lib/etapes";

const QUI = { rh: "RH", terrain: "Manager / chef", systeme: "Automatique" } as const;

/** Une étape du parcours : pastille d'état à gauche, reliée aux suivantes par un trait. */
export function Etape({
  n,
  titre,
  qui,
  etat,
  dernier,
  children,
}: {
  n: number;
  titre: string;
  qui: keyof typeof QUI;
  etat: EtatEtape;
  dernier?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className="relative flex gap-3" aria-current={etat === "en_cours" ? "step" : undefined}>
      <div className="flex flex-col items-center">
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold ${
            etat === "fait"
              ? "bg-olive text-white"
              : etat === "en_cours"
                ? "bg-zeste text-encre ring-4 ring-zeste-clair"
                : "border border-trait bg-carte text-doux"
          }`}
        >
          {etat === "fait" ? "✓" : n}
        </span>
        {!dernier && <span aria-hidden className="w-px flex-1 bg-trait" />}
      </div>
      <div className={`min-w-0 flex-1 ${dernier ? "" : "pb-6"}`}>
        <div className="flex min-h-8 flex-wrap items-baseline justify-between gap-x-2">
          <h3 className={`text-lg font-bold ${etat === "a_venir" ? "text-doux" : ""}`}>{titre}</h3>
          <span className="text-xs text-doux">{QUI[qui]}</span>
        </div>
        {children && <div className="mt-2">{children}</div>}
      </div>
    </section>
  );
}

export function Bloc({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-trait bg-carte p-4 ${className}`}>{children}</div>;
}
