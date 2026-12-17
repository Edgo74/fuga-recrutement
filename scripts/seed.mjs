// Données de démo : 4 candidats fictifs à des étapes différentes, dates calculées par rapport à aujourd'hui.
// Supprime d'abord les anciens candidats de démo (est_demo = true), pas les autres.
// Usage : node --env-file=.env.local scripts/seed.mjs
import { createClient } from "@supabase/supabase-js";
import ws from "ws";

const sb = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false }, realtime: { transport: ws } });
async function ok(promesse) {
  const { data, error } = await promesse;
  if (error) throw new Error(error.message);
  return data;
}

function jour(decalage, h, m = 0) {
  const d = new Date();
  d.setDate(d.getDate() + decalage);
  d.setHours(h, m, 0, 0);
  return d;
}
const iso = (d) => d.toISOString();
const dateSeule = (d) => d.toISOString().slice(0, 10);

const KARIM_TRANSCRIPTION = `Manager : Bonjour Karim, merci d'être venu. Tu peux me raconter ton parcours ?
Karim : Oui. J'ai fait un CAP cuisine, puis trois ans chez un traiteur à Montreuil, et depuis un an je suis commis dans une brasserie à Bastille, environ 250 couverts le midi.
Manager : Qu'est-ce qui te plaît dans le métier ?
Karim : Le rush, honnêtement. Quand ça envoie, j'aime bien. Et j'aime préparer, la mise en place le matin, que tout soit prêt.
Manager : Ici c'est une cuisine méditerranéenne, beaucoup de poisson. Tu as l'habitude ?
Karim : Le poisson un peu, je sais lever des filets de dorade et de bar. Le reste, je préfère apprendre avec le chef.
Manager : C'est un CDD de trois mois pour commencer. Tes disponibilités ?
Karim : Je suis libre dès le 4 janvier. Le soir et le week-end, pas de souci. Par contre le mardi matin j'ai un rendez-vous fixe jusqu'à fin janvier.
Manager : D'accord. Et comment ça s'est terminé à la brasserie ?
Karim : Mon contrat se termine, ils ne renouvellent pas les extras de l'hiver.`;

const KARIM_RAPPORT = {
  points_forts: [
    { texte: "Aime le rythme du service et la mise en place", citation: "Le rush, honnêtement. Quand ça envoie, j'aime bien." },
    { texte: "Sait travailler le poisson (lever des filets)", citation: "je sais lever des filets de dorade et de bar" },
  ],
  vigilance: [
    { texte: "Indisponible le mardi matin jusqu'à fin janvier", citation: "le mardi matin j'ai un rendez-vous fixe jusqu'à fin janvier" },
    { texte: "Expérience de la cuisine méditerranéenne", citation: null },
  ],
  experience: [
    { texte: "CAP cuisine, 3 ans chez un traiteur, 1 an commis en brasserie (250 couverts)", citation: "trois ans chez un traiteur à Montreuil, et depuis un an je suis commis dans une brasserie à Bastille, environ 250 couverts le midi" },
  ],
  disponibilites: [
    { texte: "Disponible à partir du 4 janvier, soirs et week-ends compris", citation: "Je suis libre dès le 4 janvier. Le soir et le week-end, pas de souci." },
  ],
};

const LUCAS_TRANSCRIPTION = `Manager : Salut Lucas, tu viens pour des extras en salle, c'est ça ?
Lucas : Oui, je suis étudiant en BTS, je cherche des extras le week-end et pendant les vacances.
Manager : Tu as déjà fait du service ?
Lucas : Deux étés en saison à Biarritz, dans un restaurant de plage. Je portais trois assiettes sans problème, et je faisais la caisse en fin de service.
Manager : Ici on a une grosse terrasse, ça bouge beaucoup. Ça te va ?
Lucas : Oui, j'aime bien quand il y a du monde. Je parle aussi anglais, ça aidait beaucoup avec les touristes.
Manager : Tu serais dispo combien d'heures par semaine ?
Lucas : Vingt heures maximum, à cause des cours. Vendredi soir, samedi et dimanche.
Manager : Les vins, tu connais ?
Lucas : Pas trop, je connais les bases, mais je ne saurais pas conseiller.`;

const LUCAS_RAPPORT = {
  points_forts: [
    { texte: "À l'aise quand il y a du monde", citation: "j'aime bien quand il y a du monde" },
    { texte: "Parle anglais avec les clients", citation: "Je parle aussi anglais, ça aidait beaucoup avec les touristes." },
  ],
  vigilance: [
    { texte: "Connaissance des vins limitée", citation: "je connais les bases, mais je ne saurais pas conseiller" },
  ],
  experience: [
    { texte: "2 saisons d'été en restaurant de plage (service, port de 3 assiettes, caisse)", citation: "Deux étés en saison à Biarritz, dans un restaurant de plage. Je portais trois assiettes sans problème" },
  ],
  disponibilites: [
    { texte: "20 h max par semaine : vendredi soir, samedi, dimanche", citation: "Vingt heures maximum, à cause des cours. Vendredi soir, samedi et dimanche." },
  ],
};

const SARAH_TRANSCRIPTION = `Chef : Bonjour Sarah. Tu postules en CDI comme cheffe de partie ?
Sarah : Oui. Je suis cheffe de partie garde-manger depuis deux ans dans un restaurant italien du 8e, avant j'étais commis chez un traiteur événementiel.
Chef : Pourquoi partir ?
Sarah : Je veux une maison avec plus de produit frais et une vraie carte de saison. Et le rooftop, honnêtement, ça me fait rêver.
Chef : Comment tu gères un commis ?
Sarah : J'explique une fois en montrant, puis je vérifie. Je préfère prendre dix minutes le matin que perdre une heure au coup de feu.
Chef : Tes dispos ?
Sarah : Préavis d'un mois, donc libre début février. Tous les services.`;

const SARAH_RAPPORT = {
  points_forts: [
    { texte: "Sait former un commis, méthode claire", citation: "J'explique une fois en montrant, puis je vérifie." },
    { texte: "Motivée par le produit frais et la carte de saison", citation: "Je veux une maison avec plus de produit frais et une vraie carte de saison." },
  ],
  vigilance: [
    { texte: "Préavis d'un mois avant de pouvoir commencer", citation: "Préavis d'un mois, donc libre début février." },
  ],
  experience: [
    { texte: "2 ans cheffe de partie garde-manger (restaurant italien), commis traiteur événementiel avant", citation: "Je suis cheffe de partie garde-manger depuis deux ans dans un restaurant italien du 8e" },
  ],
  disponibilites: [
    { texte: "Libre début février, tous les services", citation: "libre début février. Tous les services." },
  ],
};

await ok(sb.from("candidats").delete().eq("est_demo", true));

async function candidat(c) {
  const row = await ok(
    sb.from("candidats").insert({
      prenom: c.prenom, nom: c.nom, telephone: c.telephone, email: c.email, restaurant: c.restaurant,
      poste: c.poste, contrat: c.contrat, notes: c.notes, cv_path: c.cv ?? null, est_demo: true, created_at: iso(c.cree),
    }).select("id").single(),
  );
  return row.id;
}
async function histo(id, role, action, at) {
  await ok(sb.from("historique").insert({ candidat_id: id, role, action, at: iso(at) }));
}
async function entretien(id, transcription, rapport, at) {
  await ok(sb.from("entretiens").insert({
    candidat_id: id, transcription, rapport_ia: rapport, rapport, valide_par: "terrain", valide_at: iso(at), created_at: iso(at),
  }));
}
async function essai(id, debut) {
  const post = new Date(debut.getTime() - 2 * 3600 * 1000);
  await ok(sb.from("essais").insert({ candidat_id: id, debut_at: iso(debut), slack_post_at: iso(post) }));
}

// 1. Inès : fiche créée par la RH, l'entretien reste à faire (terrain)
const ines = await candidat({
  prenom: "Inès", nom: "Morel", telephone: "06 00 00 00 01", email: "ines.morel@exemple.fr",
  restaurant: "Laïa Monceau", poste: "salle", contrat: "cdi",
  notes: "Recommandée par Julie (cheffe de rang). 4 ans en brasserie, parle italien.",
  cv: "/demo/cv-ines-morel.pdf", cree: jour(0, 9, 12),
});
await histo(ines, "rh", "Fiche créée", jour(0, 9, 12));

// 2. Karim : entretien validé, essai demain 10 h, rappel programmé (on attend)
const karim = await candidat({
  prenom: "Karim", nom: "Benali", telephone: "06 00 00 00 02", email: "karim.benali@exemple.fr",
  restaurant: "Fougue", poste: "cuisine", contrat: "cdd",
  notes: "CDD 3 mois pour renforcer la brigade pendant les fêtes de fin janvier.",
  cv: "/demo/cv-karim-benali.pdf", cree: jour(-3, 10),
});
await histo(karim, "rh", "Fiche créée", jour(-3, 10));
await entretien(karim, KARIM_TRANSCRIPTION, KARIM_RAPPORT, jour(-1, 15, 30));
await histo(karim, "terrain", "Entretien enregistré, rapport IA relu et validé", jour(-1, 15, 40));
await essai(karim, jour(1, 10));
await histo(karim, "terrain", "Essai fixé", jour(-1, 15, 42));
await histo(karim, "systeme", "Rappel Slack programmé (2 h avant)", jour(-1, 15, 42));

// 3. Lucas : essai hier soir, le débrief n'est pas rempli (terrain)
const lucas = await candidat({
  prenom: "Lucas", nom: "Ferreira", telephone: "06 00 00 00 03", email: "lucas.ferreira@exemple.fr",
  restaurant: "Riviera Fuga", poste: "salle", contrat: "extra",
  notes: "Étudiant, extras week-end. Vu sur Indeed.", cree: jour(-6, 11),
});
await histo(lucas, "rh", "Fiche créée", jour(-6, 11));
await entretien(lucas, LUCAS_TRANSCRIPTION, LUCAS_RAPPORT, jour(-4, 16));
await histo(lucas, "terrain", "Entretien enregistré, rapport IA relu et validé", jour(-4, 16, 10));
await essai(lucas, jour(-1, 18, 30));
await histo(lucas, "terrain", "Essai fixé", jour(-4, 16, 12));
await histo(lucas, "systeme", "Rappel Slack envoyé dans #essais", jour(-1, 16, 30));

// 4. Sarah : débrief positif, la RH doit valider l'embauche
const sarah = await candidat({
  prenom: "Sarah", nom: "Nguyen", telephone: "06 00 00 00 04", email: "sarah.nguyen@exemple.fr",
  restaurant: "Fuga R", poste: "cuisine", contrat: "cdi",
  notes: "Cheffe de partie garde-manger. Candidature spontanée.", cree: jour(-10, 9),
});
await histo(sarah, "rh", "Fiche créée", jour(-10, 9));
await entretien(sarah, SARAH_TRANSCRIPTION, SARAH_RAPPORT, jour(-8, 14));
await histo(sarah, "terrain", "Entretien enregistré, rapport IA relu et validé", jour(-8, 14, 15));
await essai(sarah, jour(-2, 9));
await histo(sarah, "terrain", "Essai fixé", jour(-8, 14, 16));
await histo(sarah, "systeme", "Rappel Slack envoyé dans #essais", jour(-2, 7));
await ok(sb.from("debriefs").insert({
  candidat_id: sarah, decision: true, rempli_par: "terrain", created_at: iso(jour(-2, 16)),
  explication: "Très propre au garde-manger, a pris le commis en main sans qu'on lui demande. Rapide sur l'envoi.",
  tags: ["Organisée", "Rapide", "Bon esprit d'équipe"], date_debut: dateSeule(jour(48, 12)),
}));
await histo(sarah, "terrain", "Débrief rempli : oui", jour(-2, 16));

console.log("4 candidats de démo créés");
