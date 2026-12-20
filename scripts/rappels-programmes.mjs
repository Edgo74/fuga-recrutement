// Liste les rappels que Slack garde en attente dans le canal (invisibles dans Slack : seul le bot qui les a programmés les voit).
// Usage : node --env-file=.env.local scripts/rappels-programmes.mjs
const r = await fetch("https://slack.com/api/chat.scheduledMessages.list", {
  method: "POST",
  headers: { Authorization: `Bearer ${process.env.SLACK_BOT_TOKEN}`, "Content-Type": "application/json" },
  body: JSON.stringify({ channel: process.env.SLACK_CHANNEL_ID }),
});
const j = await r.json();
if (!j.ok) { console.log("erreur", j.error); process.exit(); }
console.log(j.scheduled_messages.length, "message(s) programmé(s)");
for (const m of j.scheduled_messages)
  console.log("-", new Date(m.post_at * 1000).toLocaleString("fr-FR", { timeZone: "Europe/Paris" }), ":", m.text);
