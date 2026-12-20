"use client";

import { useEffect, useRef, useState } from "react";
import { analyserEntretien, preparerEnvoiAudio } from "@/app/actions";
import { Bouton } from "./ui";

type Phase = "pret" | "enregistre" | "envoi" | "analyse" | "erreur";

// mp4 d'abord : c'est le format natif de Safari sur iPhone. Son webm, découpé en morceaux,
// perdait presque tout l'audio (0,5 s gardée sur 15 s). Chrome et Firefox savent aussi faire du webm.
function choisirFormat() {
  for (const t of ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"]) {
    if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

function duree(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Étape 2 : enregistrer l'entretien au téléphone (ou envoyer un fichier), puis lancer l'analyse. */
export function Enregistreur({ candidatId, audioDemo }: { candidatId: string; audioDemo?: string }) {
  const [phase, setPhase] = useState<Phase>("pret");
  const [erreur, setErreur] = useState("");
  const [secondes, setSecondes] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const morceaux = useRef<Blob[]>([]);
  const minuteur = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => {
    if (minuteur.current) clearInterval(minuteur.current);
    rec.current?.stream.getTracks().forEach((t) => t.stop());
  }, []);

  async function analyser(path: string) {
    setPhase("analyse");
    const r = await analyserEntretien(candidatId, path);
    if (r.erreur) {
      setErreur(r.erreur);
      setPhase("erreur");
    }
  }

  async function envoyer(fichier: Blob, extension: string) {
    setPhase("envoi");
    const prep = await preparerEnvoiAudio(candidatId, extension);
    if ("erreur" in prep && prep.erreur) {
      setErreur(prep.erreur);
      setPhase("erreur");
      return;
    }
    const { url, path } = prep as { url: string; path: string };
    const r = await fetch(url, {
      method: "PUT",
      body: fichier,
      headers: { "content-type": fichier.type || "application/octet-stream", "x-upsert": "false" },
    });
    if (!r.ok) {
      setErreur("L'envoi de l'audio a échoué. Vérifie ta connexion.");
      setPhase("erreur");
      return;
    }
    await analyser(path);
  }

  async function demarrer() {
    setErreur("");
    try {
      const flux = await navigator.mediaDevices.getUserMedia({ audio: true });
      const format = choisirFormat();
      const r = new MediaRecorder(flux, format ? { mimeType: format } : undefined);
      morceaux.current = [];
      r.ondataavailable = (e) => e.data.size > 0 && morceaux.current.push(e.data);
      r.onstop = () => {
        flux.getTracks().forEach((t) => t.stop());
        const type = r.mimeType || format || "audio/webm";
        const blob = new Blob(morceaux.current, { type });
        envoyer(blob, type.includes("mp4") ? "m4a" : "webm");
      };
      r.start(); // un seul bloc remis à l'arrêt : le plus fiable sur tous les navigateurs
      rec.current = r;
      setSecondes(0);
      minuteur.current = setInterval(() => setSecondes((s) => s + 1), 1000);
      setPhase("enregistre");
    } catch {
      setErreur("Micro inaccessible. Autorise le micro dans le navigateur, ou envoie un fichier audio.");
      setPhase("erreur");
    }
  }

  function arreter() {
    if (minuteur.current) clearInterval(minuteur.current);
    rec.current?.stop();
  }

  if (phase === "enregistre") {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-alerte bg-carte p-5">
        <div className="flex items-center gap-2 font-semibold text-alerte">
          <span className="size-3 animate-pulse rounded-full bg-alerte" aria-hidden />
          Enregistrement · <span className="tabular-nums">{duree(secondes)}</span>
        </div>
        <p className="text-center text-sm text-doux">
          Pose le téléphone entre toi et le candidat. Préviens-le que l&apos;entretien est enregistré.
        </p>
        <Bouton onClick={arreter}>Terminer l&apos;entretien</Bouton>
      </div>
    );
  }

  if (phase === "envoi" || phase === "analyse") {
    return (
      <div className="flex flex-col gap-2 rounded-2xl border border-trait bg-carte p-5" aria-live="polite">
        <p className="font-semibold">{phase === "envoi" ? "Envoi de l'audio…" : "Transcription et rapport en cours…"}</p>
        <p className="text-sm text-doux">
          {phase === "analyse"
            ? "Compte environ 30 secondes. Chaque point du rapport sera relié à la phrase exacte du candidat."
            : "Garde la page ouverte."}
        </p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-olive-clair">
          <div className="h-full w-1/3 animate-[glisse_1.4s_ease-in-out_infinite] rounded-full bg-olive" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {phase === "erreur" && (
        <p role="alert" className="rounded-xl bg-alerte-clair px-3 py-2 text-sm text-alerte">
          {erreur}
        </p>
      )}
      <Bouton onClick={demarrer}>
        <span className="size-3 rounded-full bg-alerte" aria-hidden /> Enregistrer l&apos;entretien
      </Bouton>
      <label className="flex w-full cursor-pointer items-center justify-center rounded-2xl border border-olive px-4 py-4 font-semibold text-olive">
        Envoyer un fichier audio
        <input
          type="file"
          accept="audio/*,video/mp4"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) envoyer(f, f.name.split(".").pop() ?? "mp3");
          }}
        />
      </label>
      {audioDemo && (
        <div className="rounded-2xl border border-dashed border-zeste bg-zeste-clair/50 p-4 text-sm">
          <p className="font-semibold">Pas d&apos;entretien sous la main ?</p>
          <p className="mt-1 text-doux">Un entretien fictif de 2 minutes, joué par deux voix de synthèse.</p>
          <audio controls src={audioDemo} className="mt-3 w-full" />
          <button onClick={() => analyser(audioDemo)} className="mt-3 inline-flex min-h-11 items-center rounded-full border border-olive/30 bg-carte px-4 font-semibold text-olive">
            Analyser cet entretien de démo
          </button>
        </div>
      )}
    </div>
  );
}
