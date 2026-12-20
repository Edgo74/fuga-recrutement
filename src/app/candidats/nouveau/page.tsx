import Link from "next/link";
import { FormulaireCandidat } from "./FormulaireCandidat";

export default function NouveauCandidat() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/" className="-my-2 inline-flex min-h-11 items-center text-sm text-doux">
          ← Retour
        </Link>
        <p className="mt-3 text-sm font-medium uppercase tracking-wider text-doux">Étape 1 sur 5</p>
        <h1 className="mt-1 text-3xl font-bold">Nouveau candidat</h1>
        <p className="mt-2 text-doux">
          La fiche sera visible par le manager ou le chef du restaurant, qui fera l&apos;entretien.
        </p>
      </div>
      <FormulaireCandidat />
    </div>
  );
}
