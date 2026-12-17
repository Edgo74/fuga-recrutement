// Génère public/demo/entretien-demo.mp3 : un entretien fictif (salle) joué par 2 voix de synthèse OpenAI.
// Usage : node --env-file=.env.local scripts/audio-demo.mjs   (ffmpeg requis)
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import OpenAI from "openai";

const openai = new OpenAI();
const VOIX = { M: "ash", C: "coral" };
const TON = {
  M: "Manager de restaurant parisien, français natif, ton chaleureux et direct, rythme naturel de conversation.",
  C: "Candidate serveuse, française, une trentaine d'années, un peu nerveuse au début puis à l'aise, ton naturel.",
};

const DIALOGUE = [
  ["M", "Bonjour, merci d'être venue. Installe-toi. Tu peux me parler un peu de ton parcours ?"],
  ["C", "Oui, bien sûr. Alors, j'ai commencé comme commis de salle dans une brasserie à Lyon, et depuis quatre ans je suis serveuse dans une brasserie près de l'Opéra, à peu près cent cinquante couverts le midi."],
  ["M", "D'accord. Et qu'est-ce qui te donne envie de venir chez nous ?"],
  ["C", "J'ai envie d'un endroit plus soigné, où on prend le temps de présenter les plats. Et j'adore la cuisine méditerranéenne, je suis à moitié italienne, je parle italien couramment."],
  ["M", "Ah, c'est bien, on a beaucoup de clients italiens. Comment tu gères un service très chargé, quand la terrasse est pleine ?"],
  ["C", "Je fais toujours une tournée complète avant de repartir en cuisine. Je ne reviens jamais les mains vides. Et je préviens tout de suite le chef de rang si une table attend trop."],
  ["M", "Et les vins, tu es à l'aise pour conseiller ?"],
  ["C", "Honnêtement, je connais les bases, mais je ne suis pas sommelière. Je préfère demander plutôt que dire une bêtise au client."],
  ["M", "C'est honnête. Tu as déjà eu une situation difficile avec un client ?"],
  ["C", "Oui, un client qui attendait son plat depuis quarante minutes. Je me suis excusée, j'ai expliqué, et j'ai demandé au manager de lui offrir le dessert. Il est reparti content."],
  ["M", "Très bien. Pour le poste, on cherche quelqu'un en CDI, sur des coupures, midi et soir. Ça te va ?"],
  ["C", "Les coupures, oui, ça ne me dérange pas. Par contre, le dimanche soir, ce serait compliqué pour moi."],
  ["M", "Noté. Et tu pourrais commencer quand ?"],
  ["C", "J'ai un préavis de deux semaines, donc je pourrais commencer début janvier."],
  ["M", "Parfait. On va te proposer un essai. Merci beaucoup, à très vite."],
];

const dossier = join(tmpdir(), "fuga-audio-demo");
rmSync(dossier, { recursive: true, force: true });
mkdirSync(dossier, { recursive: true });

const fichiers = [];
for (const [i, [qui, texte]] of DIALOGUE.entries()) {
  const r = await openai.audio.speech.create({
    model: "gpt-4o-mini-tts",
    voice: VOIX[qui],
    input: texte,
    instructions: TON[qui],
    response_format: "wav",
  });
  const f = join(dossier, `${String(i).padStart(2, "0")}.wav`);
  writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  fichiers.push(f);
  process.stdout.write(".");
}

// Assemblage avec 0,6 s de silence entre les répliques
const silence = join(dossier, "silence.wav");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono", "-t", "0.6", silence]);
const liste = join(dossier, "liste.txt");
writeFileSync(liste, fichiers.flatMap((f) => [`file '${f.replace(/\\/g, "/")}'`, `file '${silence.replace(/\\/g, "/")}'`]).join("\n"));
mkdirSync("public/demo", { recursive: true });
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", liste, "-ac", "1", "-b:a", "64k", "public/demo/entretien-demo.mp3"]);
console.log("\npublic/demo/entretien-demo.mp3 créé");
