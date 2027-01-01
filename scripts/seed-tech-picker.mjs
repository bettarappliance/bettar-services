// Uploads the tech picker rules and the team list to Firestore.
//
// The rules file (tech-picker-data.local.json) stays on the admin's computer and
// is git-ignored: it holds internal routing details that must not be committed.
//
// Usage (from the repo root):
//   node --env-file=.env scripts/seed-tech-picker.mjs
//
// It asks for the admin email and password. Firestore rules only allow the
// admin account to write these documents.

import { readFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getFirestore, doc, setDoc } from "firebase/firestore";

const DATA_FILE = new URL("../tech-picker-data.local.json", import.meta.url);

function ask(question, { hidden = false } = {}) {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      rl._writeToOutput = (s) => {
        if (s.includes(question)) rl.output.write(s);
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

const raw = JSON.parse(await readFile(DATA_FILE, "utf8"));
const { staff = [], ...picker } = raw;
if (!Array.isArray(picker.techs) || !picker.tiers) {
  console.error("tech-picker-data.local.json is missing techs or tiers.");
  process.exit(1);
}

const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});
const auth = getAuth(app);
const db = getFirestore(app);

const email = await ask("Admin email: ");
const password = await ask("Admin password: ", { hidden: true });
await signInWithEmailAndPassword(auth, email, password);

await setDoc(doc(db, "internal", "techPicker"), picker);
console.log(`Uploaded tech picker rules (${picker.techs.length} techs).`);

for (const member of staff) {
  if (!member.uid) continue;
  await setDoc(doc(db, "staff", member.uid), { name: member.name ?? "", email: member.email ?? "" }, { merge: true });
  console.log(`Team access: ${member.name ?? member.uid}`);
}

await signOut(auth);
process.exit(0);
