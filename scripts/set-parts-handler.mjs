// Lets a team member mark parts as in office, in truck or installed on /team/parts.
// Everyone else on the team can still add parts, ETAs and tracking numbers.
//
// Usage (from the repo root):
//   node --env-file=.env scripts/set-parts-handler.mjs name@bettarservices.com
//   node --env-file=.env scripts/set-parts-handler.mjs name@bettarservices.com off

import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

const [email, mode] = process.argv.slice(2).map((s) => (s ?? "").trim());
if (!email || !email.includes("@") || (mode && mode !== "off")) {
  console.error("Usage: node --env-file=.env scripts/set-parts-handler.mjs name@bettarservices.com [off]");
  process.exit(1);
}

const sa = JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 ?? "", "base64").toString("utf8"));
const app = initializeApp({ credential: cert(sa) });
const user = await getAuth(app).getUserByEmail(email);
const ref = getFirestore(app).doc(`staff/${user.uid}`);
const doc = await ref.get();
if (!doc.exists) {
  console.error(`${email} isn't on the team list yet. Run scripts/add-staff.mjs first.`);
  process.exit(1);
}
await ref.set({ partsHandler: mode !== "off" }, { merge: true });
console.log(`${doc.data()?.name ?? email}: ${mode === "off" ? "can no longer" : "can now"} mark parts as arrived.`);
process.exit(0);
