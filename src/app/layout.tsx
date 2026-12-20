import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import Link from "next/link";
import { roleCourant } from "@/lib/data";
import { SelecteurRole } from "@/components/SelecteurRole";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"] });
const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "FUGA · Recrutement",
  description: "Du CV à l'embauche : un seul dossier partagé entre la RH et le terrain.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#2f4a36",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const role = await roleCourant();
  return (
    <html lang="fr" className={`${bricolage.variable} ${figtree.variable}`}>
      <body className="antialiased">
        <header className="sticky top-0 z-20 border-b border-trait bg-fond/90 backdrop-blur">
          <div className="mx-auto flex max-w-xl items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="-my-2 whitespace-nowrap py-2 font-titre text-lg font-bold tracking-tight text-olive">
              FUGA <span className="hidden font-normal text-doux min-[360px]:inline">recrutement</span>
            </Link>
            <SelecteurRole role={role} />
          </div>
        </header>
        <main className="mx-auto max-w-xl px-4 pb-24 pt-4">{children}</main>
      </body>
    </html>
  );
}
