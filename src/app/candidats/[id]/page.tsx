import Link from "next/link";
import { notFound } from "next/navigation";
import { lireDossier, lireHistorique, roleCourant, urlSignee } from "@/lib/data";
import { ETAPES, etatEtape, formatHeure, formatJour, formatJourHeure, prochaineAction } from "@/lib/etapes";
import { LIBELLE_CONTRAT, LIBELLE_POSTE } from "@/lib/types";
import { Pastille } from "@/components/CarteCandidat";
import { Bloc, Etape } from "@/components/Etape";
import { RapportVue } from "@/components/RapportVue";
import { Enregistreur } from "@/components/Enregistreur";
import { RapportEditeur } from "@/components/RapportEditeur";
import { BoutonTestSlack, FormEssai } from "@/components/FormEssai";
import { FormDebrief } from "@/components/FormDebrief";
import { ValidationRh } from "@/components/ValidationRh";
import { CarteOutil } from "@/components/CarteOutil";
import { creneauSkello, fichePayfit } from "@/lib/integrations";

// Entretien fictif livré avec l'app, pour tester sans enregistrer
const AUDIO_DEMO = "/demo/entretien-demo.mp3";
export const maxDuration = 120;

export const dynamic = "force-dynamic";

const dateCourte = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Europe/Paris" });
const dateLongue = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });

export default async function Fiche({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [d, role, historique] = await Promise.all([lireDossier(id), roleCourant(), lireHistorique(id)]);
  if (!d) notFound();

  const p = prochaineAction(d);
  const [cvUrl, audioUrl] = await Promise.all([urlSignee(d.cv_path), urlSignee(d.entretien?.audio_path ?? null)]);
  const etat = (n: number) => etatEtape(n, d);
  const skello = creneauSkello(d);
  const payfit = fichePayfit(d);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/" className="-my-2 inline-flex min-h-11 items-center text-sm text-doux">
          ← Retour
        </Link>
        <h1 className="mt-3 text-3xl font-bold">
          {d.prenom} {d.nom}
        </h1>
        <p className="mt-1 text-doux">
          {LIBELLE_POSTE[d.poste]} · {LIBELLE_CONTRAT[d.contrat]} · {d.restaurant}
        </p>
        <div className="mt-3">
          <Pastille p={p} role={role} />
        </div>
      </div>

      <div>
        <Etape n={1} titre={ETAPES[0].titre} qui="rh" etat={etat(1)}>
          <Bloc className="flex flex-col gap-2 text-sm">
            {d.notes && <p className="text-base">{d.notes}</p>}
            <div className="flex flex-wrap gap-2">
              {cvUrl && (
                <a href={cvUrl} target="_blank" className="inline-flex min-h-11 items-center rounded-full bg-olive-clair px-4 font-semibold text-olive">
                  Voir le CV
                </a>
              )}
              {d.telephone && (
                <a href={`tel:${d.telephone}`} className="inline-flex min-h-11 items-center rounded-full bg-olive-clair px-4 font-semibold text-olive">
                  Appeler
                </a>
              )}
              {d.email && (
                <a href={`mailto:${d.email}`} className="inline-flex min-h-11 items-center rounded-full bg-olive-clair px-4 font-semibold text-olive">
                  Écrire
                </a>
              )}
            </div>
          </Bloc>
        </Etape>

        <Etape n={2} titre={ETAPES[1].titre} qui="terrain" etat={etat(2)}>
          {!d.entretien?.rapport_ia ? (
            p.etape === 2 &&
            (role === "terrain" ? (
              <Enregistreur candidatId={d.id} audioDemo={AUDIO_DEMO} />
            ) : (
              <AFaire libelle={p.libelle} pourMoi={false} />
            ))
          ) : !d.entretien.valide_at ? (
            role === "terrain" ? (
              <RapportEditeur
                candidatId={d.id}
                initial={d.entretien.rapport ?? d.entretien.rapport_ia}
                transcription={d.entretien.transcription ?? ""}
              />
            ) : (
              <AFaire libelle={p.libelle} pourMoi={false} />
            )
          ) : (
            <div className="flex flex-col gap-3">
              {audioUrl && <audio controls src={audioUrl} className="w-full" />}
              <Bloc>
                <RapportVue rapport={d.entretien.rapport ?? d.entretien.rapport_ia} />
              </Bloc>
              {d.entretien.transcription && (
                <details className="rounded-2xl border border-trait bg-carte p-4 text-sm">
                  <summary className="-my-3 cursor-pointer py-3 font-semibold">Transcription complète</summary>
                  <p className="mt-3 whitespace-pre-line text-doux">{d.entretien.transcription}</p>
                </details>
              )}
              {d.essai && (
                <p>
                  Essai le <strong>{formatJourHeure(new Date(d.essai.debut_at))}</strong>
                </p>
              )}
              {role === "terrain" && !d.debrief && !d.refuse && (!d.essai || new Date(d.essai.debut_at) > new Date()) && (
                <FormEssai candidatId={d.id} actuel={d.essai?.debut_at} />
              )}
              {role === "rh" && !d.essai && <AFaire libelle={p.libelle} pourMoi={false} />}
            </div>
          )}
        </Etape>

        <Etape n={3} titre={ETAPES[2].titre} qui="systeme" etat={etat(3)}>
          {d.essai && (
            <Bloc className="flex flex-col gap-3 text-sm">
              {d.essai.slack_post_at ? (
                <p>
                  {new Date(d.essai.slack_post_at) > new Date() ? "Message programmé" : "Message envoyé"} dans{" "}
                  <strong>#essais</strong> le {formatJour(new Date(d.essai.slack_post_at))} à{" "}
                  {formatHeure(new Date(d.essai.slack_post_at))}, 2 h avant l&apos;arrivée.
                </p>
              ) : (
                <p className="text-doux">
                  {d.refuse
                    ? "Pas de rappel : le candidat n'a pas été retenu."
                    : "Rappel non programmé (essai trop proche ou Slack indisponible)."}
                </p>
              )}
              <BoutonTestSlack candidatId={d.id} />
            </Bloc>
          )}
          {skello && (
            <div className="mt-3">
              <CarteOutil
                outil="Skello"
                titre="créneau d'essai au planning"
                lignes={[
                  ["Restaurant", skello.shift.establishment],
                  ["Équipe", skello.shift.team],
                  ["Horaire", `${formatJourHeure(new Date(skello.shift.starts_at))} → ${formatHeure(new Date(skello.shift.ends_at))}`],
                  ["Statut", "Invité (pas encore salarié)"],
                ]}
                donnees={skello}
              />
            </div>
          )}
        </Etape>

        <Etape n={4} titre={ETAPES[3].titre} qui="terrain" etat={etat(4)}>
          {d.debrief ? (
            <Bloc className="flex flex-col gap-2 text-sm">
              <p className={`text-base font-bold ${d.debrief.decision ? "text-ok" : "text-alerte"}`}>
                {d.debrief.decision ? `Oui, on garde ${d.prenom}` : "Non retenu·e"}
              </p>
              {d.debrief.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {d.debrief.tags.map((t) => (
                    <span key={t} className="rounded-full bg-olive-clair px-2.5 py-1 text-xs font-semibold text-olive">
                      {t}
                    </span>
                  ))}
                </div>
              )}
              {d.debrief.explication && <p>{d.debrief.explication}</p>}
              {d.debrief.decision && d.debrief.date_debut && (
                <p className="text-doux">
                  Début le {dateLongue.format(new Date(d.debrief.date_debut))}
                  {d.debrief.date_fin && `, fin le ${dateLongue.format(new Date(d.debrief.date_fin))}`}
                  {d.debrief.heures_semaine && ` · ${d.debrief.heures_semaine} h dispo par semaine`}
                </p>
              )}
            </Bloc>
          ) : d.essai && !d.refuse && d.entretien?.valide_at ? (
            role === "terrain" ? (
              p.etape === 4 ? (
                <FormDebrief candidatId={d.id} contrat={d.contrat} prenom={d.prenom} />
              ) : (
                <details className="group">
                  <summary className="-my-3 cursor-pointer py-3 text-sm font-semibold text-olive">
                    L&apos;essai a déjà eu lieu ? Remplir le débrief
                  </summary>
                  <div className="mt-3">
                    <FormDebrief candidatId={d.id} contrat={d.contrat} prenom={d.prenom} />
                  </div>
                </details>
              )
            ) : (
              p.etape === 4 && <AFaire libelle={p.libelle} pourMoi={false} />
            )
          ) : null}
        </Etape>

        <Etape n={5} titre={ETAPES[4].titre} qui="rh" etat={etat(5)} dernier>
          {payfit && (
            <div className="flex flex-col gap-3">
              <CarteOutil
                outil="Payfit"
                titre={d.valide_rh_at ? "fiche salarié prête" : "fiche salarié (brouillon)"}
                lignes={[
                  ["Salarié", `${d.prenom} ${d.nom}`],
                  ["Contrat", payfit.contract.type],
                  ["Poste", `${payfit.contract.job_title}, ${d.restaurant}`],
                  ["Début", payfit.contract.start_date ? dateLongue.format(new Date(payfit.contract.start_date)) : "à définir"],
                  ["Fin", payfit.contract.end_date ? dateLongue.format(new Date(payfit.contract.end_date)) : null],
                  ["Heures / semaine", payfit.contract.weekly_hours],
                  ["Convention", "HCR (IDCC 1979)"],
                  ["Infos perso", "remplies par le salarié via l'invitation Payfit"],
                ]}
                donnees={payfit}
              />
              {role === "rh" ? (
                <ValidationRh
                  candidatId={d.id}
                  pieces={d.pieces ?? {}}
                  valide={!!d.valide_rh_at}
                  dpaeFaite={d.dpae_faite}
                  dateDebut={d.debrief?.date_debut ?? null}
                />
              ) : (
                p.etape === 5 && <AFaire libelle={p.libelle} pourMoi={false} />
              )}
            </div>
          )}
        </Etape>
      </div>

      {historique.length > 0 && (
        <section>
          <h2 className="text-lg font-bold">Historique</h2>
          <ol className="mt-3 flex flex-col gap-2 text-sm">
            {historique.map((h) => (
              <li key={h.id} className="flex gap-3">
                <span className="w-14 shrink-0 tabular-nums text-doux">{dateCourte.format(new Date(h.at))}</span>
                <span>
                  {h.action}{" "}
                  <span className="text-doux">
                    · {h.role === "rh" ? "RH" : h.role === "terrain" ? "terrain" : "auto"}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}

function AFaire({ libelle, pourMoi }: { libelle: string; pourMoi: boolean }) {
  return (
    <Bloc className={pourMoi ? "border-zeste bg-zeste-clair" : ""}>
      <p className="font-semibold">{libelle}</p>
      {!pourMoi && <p className="mt-1 text-sm text-doux">En attente de l&apos;autre équipe.</p>}
    </Bloc>
  );
}
