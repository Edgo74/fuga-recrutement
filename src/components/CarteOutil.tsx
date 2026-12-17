/** Carte « ce qui part vers Skello / Payfit » : résumé lisible + données exactes dépliables. */
export function CarteOutil({
  outil,
  titre,
  lignes,
  donnees,
}: {
  outil: "Skello" | "Payfit";
  titre: string;
  lignes: [string, string | number | null | undefined][];
  donnees: unknown;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-trait bg-carte text-sm">
      <div className="flex items-center justify-between gap-2 border-b border-trait bg-fond px-4 py-2.5">
        <span className="font-semibold">
          {outil} · <span className="font-normal">{titre}</span>
        </span>
        <span className="rounded-full border border-trait px-2 py-0.5 text-xs text-doux">simulé</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 px-4 py-3">
        {lignes
          .filter(([, v]) => v !== null && v !== undefined && v !== "")
          .map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-doux">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
      </dl>
      <details className="border-t border-trait px-4 py-2.5">
        <summary className="cursor-pointer text-xs font-semibold text-olive">Données envoyées (JSON)</summary>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-encre p-3 text-xs leading-relaxed text-white">
          {JSON.stringify(donnees, null, 2)}
        </pre>
      </details>
    </div>
  );
}
