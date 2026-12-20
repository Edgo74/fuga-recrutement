import { afterEach, describe, expect, it, vi } from "vitest";
import { annuler, envoyerMaintenant, messageRappel, programmer } from "./slack";

const MSG = messageRappel(
  { prenom: "Inès", nom: "Martin", poste: "salle", contrat: "cdi", restaurant: "Fougue", telephone: null },
  new Date("2026-12-15T09:00:00Z"),
  "https://exemple.test/candidats/c1",
);

function avecSlack(reponse: () => Promise<Response>) {
  vi.stubEnv("SLACK_BOT_TOKEN", "xoxb-test");
  vi.stubEnv("SLACK_CHANNEL_ID", "C123");
  const f = vi.fn(reponse);
  vi.stubGlobal("fetch", f);
  return f;
}
const json = (corps: unknown, status = 200) => async () => new Response(JSON.stringify(corps), { status });

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("exercice de panne : Slack", () => {
  it("programme le message 2 h avant, avec un délai max sur l'appel", async () => {
    const f = avecSlack(json({ ok: true, scheduled_message_id: "Q1" }));
    await expect(programmer(MSG, new Date("2026-12-15T07:00:00Z"))).resolves.toBe("Q1");
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://slack.com/api/chat.scheduleMessage");
    expect(JSON.parse(init.body as string)).toMatchObject({ channel: "C123", post_at: 1797318000 });
    expect(init.signal).toBeInstanceOf(AbortSignal);
  });

  it("Slack refuse (jeton révoqué) : erreur explicite", async () => {
    avecSlack(json({ ok: false, error: "invalid_auth" }));
    await expect(envoyerMaintenant(MSG)).rejects.toThrow("Slack chat.postMessage : invalid_auth");
  });

  it("Slack en panne (page HTML 503) : erreur, pas de plantage silencieux", async () => {
    avecSlack(async () => new Response("<html>503</html>", { status: 503 }));
    await expect(envoyerMaintenant(MSG)).rejects.toThrow();
  });

  it("Slack ne répond pas : on abandonne au bout de 10 s au lieu de bloquer", async () => {
    vi.useFakeTimers();
    avecSlack(() => new Promise(() => {})); // ne répond jamais
    // le délai est porté par AbortSignal.timeout : on vérifie qu'il vaut 10 s
    const spy = vi.spyOn(AbortSignal, "timeout");
    void envoyerMaintenant(MSG).catch(() => {});
    expect(spy).toHaveBeenCalledWith(10_000);
    vi.useRealTimers();
  });

  it("variables Slack absentes : erreur claire", async () => {
    vi.stubEnv("SLACK_BOT_TOKEN", "");
    await expect(envoyerMaintenant(MSG)).rejects.toThrow("SLACK_BOT_TOKEN / SLACK_CHANNEL_ID manquants");
  });

  it("annuler un rappel ne casse jamais le déplacement d'un essai (Slack en panne ou non configuré)", async () => {
    avecSlack(async () => { throw new TypeError("fetch failed"); });
    await expect(annuler("Q1")).resolves.toBeUndefined();
    vi.stubEnv("SLACK_BOT_TOKEN", "");
    await expect(annuler("Q1")).resolves.toBeUndefined();
  });
});
