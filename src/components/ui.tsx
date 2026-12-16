import type { ReactNode } from "react";

export function Champ({
  label,
  aide,
  children,
}: {
  label: string;
  aide?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold">{label}</span>
      {children}
      {aide && <span className="text-xs text-doux">{aide}</span>}
    </label>
  );
}

export const classeInput =
  "w-full rounded-xl border border-trait bg-carte px-3 py-3 text-base outline-none focus:border-olive";

/** Choix unique sous forme de gros boutons faciles à toucher (radio natifs). */
export function Choix({
  name,
  options,
  defaut,
  legende,
}: {
  name: string;
  options: { valeur: string; label: string; detail?: string }[];
  defaut?: string;
  legende: string;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold">{legende}</legend>
      <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map((o) => (
          <label
            key={o.valeur}
            className="cursor-pointer rounded-xl border border-trait bg-carte px-2 py-3 text-center has-[:checked]:border-olive has-[:checked]:bg-olive has-[:checked]:text-white"
          >
            <input
              type="radio"
              name={name}
              value={o.valeur}
              defaultChecked={o.valeur === defaut}
              className="sr-only"
            />
            <span className="block font-semibold">{o.label}</span>
            {o.detail && <span className="block text-xs opacity-75">{o.detail}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Bouton({
  children,
  enCours,
  variante = "plein",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { enCours?: boolean; variante?: "plein" | "contour" }) {
  return (
    <button
      {...props}
      disabled={enCours || props.disabled}
      className={`flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-4 font-semibold disabled:opacity-60 ${
        variante === "plein" ? "bg-olive text-white" : "border border-olive text-olive"
      } ${props.className ?? ""}`}
    >
      {children}
    </button>
  );
}
