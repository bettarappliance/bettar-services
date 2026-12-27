// Prints how Jobber's API describes jobs, custom fields and line items, plus
// the names of this account's custom fields. Read-only. It prints field names
// and types only, never customer data.
//
// Usage (from the repo root):
//   node --env-file=.env scripts/jobber-schema.mjs

import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const sa = JSON.parse(Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64 ?? "", "base64").toString("utf8"));
const db = getFirestore(initializeApp({ credential: cert(sa) }));

function expiryOf(token) {
  try {
    return JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")).exp * 1000;
  } catch {
    return 0;
  }
}

// Same token handling as the website: refresh when expired and save the rotated token.
async function accessToken() {
  const ref = db.doc("secrets/jobber");
  const t = (await ref.get()).data();
  if (!t) throw new Error("Jobber isn't connected. Connect it on /team/caller first.");
  if (t.expiresAt - Date.now() > 60_000) return t.accessToken;
  const res = await fetch("https://api.getjobber.com/api/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.JOBBER_CLIENT_ID,
      client_secret: process.env.JOBBER_CLIENT_SECRET,
      grant_type: "refresh_token",
      refresh_token: t.refreshToken,
    }),
  });
  if (!res.ok) throw new Error(`Jobber token refresh failed (${res.status})`);
  const j = await res.json();
  const next = { accessToken: j.access_token, refreshToken: j.refresh_token, expiresAt: expiryOf(j.access_token), updatedAt: new Date().toISOString() };
  await ref.set(next);
  return next.accessToken;
}

async function gql(query, variables = {}) {
  const res = await fetch("https://api.getjobber.com/api/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${await accessToken()}`,
      "Content-Type": "application/json",
      "X-JOBBER-GRAPHQL-VERSION": process.env.JOBBER_API_VERSION || "2025-04-16",
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json();
  if (body.errors?.length) return { errors: body.errors.map((e) => e.message) };
  return body.data;
}

const TYPE = `
  query T($name: String!) {
    __type(name: $name) {
      name
      kind
      possibleTypes { name }
      fields { name type { name kind ofType { name kind ofType { name kind ofType { name kind } } } } }
    }
  }
`;

const typeName = (t) => {
  if (!t) return "?";
  if (t.kind === "NON_NULL") return `${typeName(t.ofType)}!`;
  if (t.kind === "LIST") return `[${typeName(t.ofType)}]`;
  return t.name;
};
const baseName = (t) => (t?.ofType ? baseName(t.ofType) : t?.name);

async function describe(name, only) {
  const d = await gql(TYPE, { name });
  const t = d.__type;
  if (!t) {
    console.log(`\n${name}: not found ${d.errors ? d.errors.join("; ") : ""}`);
    return null;
  }
  console.log(`\n${name} (${t.kind})`);
  if (t.possibleTypes) console.log(`  one of: ${t.possibleTypes.map((p) => p.name).join(", ")}`);
  for (const f of t.fields ?? []) {
    if (only && !only.test(f.name)) continue;
    console.log(`  ${f.name}: ${typeName(f.type)}`);
  }
  return t;
}

const job = await describe("Job", /custom|lineItem/i);
const cf = job?.fields?.find((f) => /custom/i.test(f.name));
if (cf) {
  const union = await describe(baseName(cf.type));
  for (const p of union?.possibleTypes ?? []) await describe(p.name);
  const nodeField = union?.fields?.find((f) => f.name === "nodes");
  if (nodeField) {
    const node = await describe(baseName(nodeField.type));
    for (const p of node?.possibleTypes ?? []) await describe(p.name);
  }
}
const li = job?.fields?.find((f) => /lineItem/i.test(f.name));
if (li) {
  const conn = await describe(baseName(li.type));
  const nodes = conn?.fields?.find((f) => f.name === "nodes");
  if (nodes) await describe(baseName(nodes.type), /name|description/i);
}
await describe("CustomFieldConfigurationDropdown");

const conf = await gql(`{
  customFieldConfigurations(first: 50) {
    nodes {
      __typename
      ... on CustomFieldConfigurationDropdown { name appliesTo }
      ... on CustomFieldConfigurationText { name appliesTo }
    }
  }
}`);
console.log("\nThis account's custom fields:");
if (conf.errors) console.log("  " + conf.errors.join("; "));
for (const n of conf.customFieldConfigurations?.nodes ?? []) {
  if (n.name) console.log(`  ${n.name} (${n.__typename.replace("CustomFieldConfiguration", "")}, ${n.appliesTo})`);
}
process.exit(0);
