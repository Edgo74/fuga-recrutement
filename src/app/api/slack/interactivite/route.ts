// Slack prévient l'app à chaque clic sur un bouton du rappel (« Ouvrir la fiche »).
// Le bouton est un simple lien : il suffit de répondre 200, sinon Slack affiche un ⚠ à côté.
export function POST() {
  return new Response(null, { status: 200 });
}
