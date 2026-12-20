import "server-only";
import { formatHeure, formatJour } from "./etapes";
import { LIBELLE_CONTRAT, LIBELLE_POSTE, type Candidat } from "./types";

const API = "https://slack.com/api";
const DELAI_MS = 10_000; // Slack répond en < 1 s ; au-delà on abandonne au lieu de bloquer l'écran

function config() {
  const token = process.env.SLACK_BOT_TOKEN;
  const canal = process.env.SLACK_CHANNEL_ID;
  if (!token || !canal) throw new Error("SLACK_BOT_TOKEN / SLACK_CHANNEL_ID manquants");
  return { token, canal };
}

async function appel(methode: string, corps: Record<string, unknown>) {
  const { token } = config();
  const r = await fetch(`${API}/${methode}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(corps),
    signal: AbortSignal.timeout(DELAI_MS),
  });
  const json = await r.json();
  if (!json.ok) throw new Error(`Slack ${methode} : ${json.error}`);
  return json;
}

export function messageRappel(c: Pick<Candidat, "prenom" | "nom" | "poste" | "contrat" | "restaurant" | "telephone">, debut: Date, lien: string) {
  const texte = `Essai dans 2 h : ${c.prenom} ${c.nom}, ${LIBELLE_POSTE[c.poste].toLowerCase()}, arrivée ${formatHeure(debut)}`;
  const blocks = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text:
          `:alarm_clock: *Essai dans 2 h à ${c.restaurant}*\n` +
          `*${c.prenom} ${c.nom}* arrive à *${formatHeure(debut)}* (${formatJour(debut)})\n` +
          `Poste : ${LIBELLE_POSTE[c.poste]} · ${LIBELLE_CONTRAT[c.contrat]}` +
          (c.telephone ? `\nTél. : ${c.telephone}` : ""),
      },
    },
    {
      type: "actions",
      elements: [{ type: "button", text: { type: "plain_text", text: "Ouvrir la fiche" }, url: lien }],
    },
  ];
  return { texte, blocks };
}

/** Programme le message chez Slack : il partira tout seul à l'heure dite, sans tâche planifiée de notre côté. */
export async function programmer(msg: ReturnType<typeof messageRappel>, envoiA: Date) {
  const { canal } = config();
  const r = await appel("chat.scheduleMessage", {
    channel: canal,
    post_at: Math.floor(envoiA.getTime() / 1000),
    text: msg.texte,
    blocks: msg.blocks,
  });
  return r.scheduled_message_id as string;
}

export async function annuler(id: string) {
  try {
    const { canal } = config();
    await appel("chat.deleteScheduledMessage", { channel: canal, scheduled_message_id: id });
  } catch {
    // déjà parti, déjà supprimé ou Slack indisponible : on n'empêche pas de déplacer l'essai
  }
}

export async function envoyerMaintenant(msg: ReturnType<typeof messageRappel>) {
  const { canal } = config();
  await appel("chat.postMessage", { channel: canal, text: `[Test] ${msg.texte}`, blocks: msg.blocks });
}
