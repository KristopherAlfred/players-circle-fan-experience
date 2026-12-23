// Checks the Google Places key in .env.local with one real search, and says in plain words what to fix. Never prints the key.
// Run it with: bun run check:places
const key = process.env["GOOGLE_PLACES_API_KEY"]?.trim();
if (!key) { console.log("No key found. Paste it after GOOGLE_PLACES_API_KEY= in .env.local, save the file, and run this again."); process.exit(1); }
const r = await fetch("https://places.googleapis.com/v1/places:searchText", { method: "POST", headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "places.displayName,places.rating" }, body: JSON.stringify({ textQuery: "pizza restaurant near United Center, Chicago", pageSize: 3 }) }).catch(() => null);
if (!r) { console.log("Couldn't reach Google. Check your internet connection and try again."); process.exit(1); }
const d = await r.json().catch(() => ({})) as { places?: { displayName?: { text?: string }; rating?: number }[]; error?: { message?: string; status?: string; details?: { reason?: string }[] } };
if (r.ok) { console.log("Google Places is connected. Found:"); for (const p of d.places ?? []) console.log(`  ${p.displayName?.text ?? "Unnamed"}${p.rating ? ` (${p.rating})` : ""}`); console.log("Start the app with: bun run dev"); process.exit(0); }
const why = `${d.error?.details?.map(x => x.reason).join(" ") ?? ""} ${d.error?.message ?? ""}`.replaceAll(key, "[key]");
console.log(/API_KEY_INVALID|not valid/i.test(why) ? "Google doesn't recognize this key. Copy it again from Google Cloud, with no spaces or quotes."
  : /SERVICE_DISABLED|has not been used|disabled/i.test(why) ? "The key is real, but Places API (New) is off for its project. Turn it on in Google Cloud, wait a few minutes, and run this again."
  : /BILLING/i.test(why) ? "Google needs a billing account on this project before it answers searches."
  : /REFERRER|IP_ADDRESS|ANDROID|IOS/i.test(why) ? "The key only allows certain websites, addresses or apps. FanCircle calls Google from its server, so set Application restrictions to None and keep the API restriction to Places API (New)."
  : /API_KEY_SERVICE_BLOCKED|blocked/i.test(why) ? "The key isn't allowed to use Places API (New). Add it under the key's API restrictions."
  : r.status === 429 ? "This project has reached its Google limit for now." : `Google said no (${r.status}): ${why.trim()}`);
process.exit(1);
