// Adds a team member to the /team pages.
//
// Creates their Firebase login (or reuses it if it exists), adds them to the
// team list, saves them in tech-picker-data.local.json so later seed runs keep
// them, and emails them a link to set their own password. Nobody else ever
// sees or types their password.
//
// Usage (from the repo root):
//   node --env-file=.env scripts/add-staff.mjs "Kathleen" kathleen@example.com

import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { cert, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { initializeApp as initClient } from "firebase/app";
import { getAuth as getClientAuth, sendPasswordResetEmail } from "firebase/auth";

const [name, email] = process.argv.slice(2).map((s) => (s ?? "").trim());
if (!name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
  console.error('Usage: node --env-file=.env scripts/add-staff.mjs "Name" name@bettarservices.com');
  process.exit(1);
}

const sa = JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 ?? "", "base64").toString("utf8"));
const admin = initializeApp({ credential: cert(sa) });
const auth = getAuth(admin);
const db = getFirestore(admin);

let user;
try {
  user = await auth.getUserByEmail(email);
  console.log(`Login already exists for ${email}.`);
} catch (e) {
  if (e?.code !== "auth/user-not-found") throw e;
  // A long random password nobody knows; they set their own from the email link.
  user = await auth.createUser({ email, password: randomBytes(24).toString("base64url"), displayName: name });
  console.log(`Created login for ${email}.`);
}

// merge keeps other flags on their record (like partsHandler) if they were added before.
await db.doc(`staff/${user.uid}`).set({ name, email }, { merge: true });
console.log(`Added ${name} to the team list.`);

// Keep them in the local rules file so a later seed run doesn't drop them.
const file = new URL("../tech-picker-data.local.json", import.meta.url);
const rules = JSON.parse(await readFile(file, "utf8"));
rules.staff = (rules.staff ?? []).filter((s) => s.uid !== user.uid);
rules.staff.push({ uid: user.uid, name, email });
await writeFile(file, JSON.stringify(rules, null, 2));

// Firebase sends the "set your password" email.
const client = initClient({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});
await sendPasswordResetEmail(getClientAuth(client), email);
console.log(`Sent ${email} a link to set their password.`);
process.exit(0);
