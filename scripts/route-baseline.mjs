// Route baseline export (read-only).
// Reads visits for a date range from Jobber using the caller-lookup Jobber
// connection, and writes one row per visit with only what a routing analysis
// needs: date, start/end time, assigned team members, service ZIP/city and
// title flags. No customer names, phone numbers or street addresses.
//
// Usage (from the repo root):
//   node --env-file=.env scripts/route-baseline.mjs 2026-11-28 2026-12-27
// Output: route-baseline.local.json (git-ignored by *.local.json)

import { readFile, writeFile } from "node:fs/promises";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const [from = "2026-11-28", to = "2026-12-27"] = process.argv.slice(2);
const OUT = new URL("../route-baseline.local.json", import.meta.url);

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

const QUERY = `
  query Visits($after: String, $from: ISO8601DateTime!, $to: ISO8601DateTime!) {
    visits(first: 50, after: $after, filter: { startAt: { after: $from, before: $to } }) {
      nodes {
        startAt
        endAt
        allDay
        isComplete
        title
        assignedUsers(first: 4) { nodes { name { full } } }
        job {
          jobNumber
          title
          property { address { city postalCode } }
          customFields {
            __typename
            ... on CustomFieldDropdown { label valueDropdown }
            ... on CustomFieldText { label valueText }
          }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`;

async function gql(variables) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch("https://api.getjobber.com/api/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await accessToken()}`,
        "Content-Type": "application/json",
        "X-JOBBER-GRAPHQL-VERSION": process.env.JOBBER_API_VERSION || "2025-04-16",
      },
      body: JSON.stringify({ query: QUERY, variables }),
    });
    const body = await res.json();
    if (body.errors?.some((e) => /throttled/i.test(e.message))) {
      await new Promise((r) => setTimeout(r, 3000));
      continue;
    }
    if (body.errors?.length) throw new Error(body.errors.map((e) => e.message).join("; "));
    return body.data;
  }
  throw new Error("Jobber kept throttling; try again in a minute.");
}

// Appliance types read from the visit and job titles (CSR codes and plain words).
const APPLIANCE_PATTERNS = {
  cooking: /\b(G\s?RNG|RNG|GAS\s?C\/T|C\/T|DBL\s?W\/O|W\/O|OTR|range|oven|stove|cooktop|microwave)\b/i,
  refrigeration: /\b(RFG|I\/M|B\/C|W\/C|refrigerator|fridge|freezer|ice\s?maker|wine\s?cooler)\b/i,
  dishwasher: /\b(D\/W|dishwasher)\b/i,
  washer: /\b(A\/W|washer|washing machine)\b/i,
  dryer: /\b(A\/D|G\/D|dryer)\b/i,
  disposerCompactor: /\b(DISP|T\/C|disposer|disposal|compactor)\b/i,
};
const appliancesIn = (title) =>
  Object.entries(APPLIANCE_PATTERNS)
    .filter(([, re]) => re.test(title))
    .map(([name]) => name);

// Brand tiers read from the titles, using the brand lists in the tech picker rules.
// When two brands overlap ("GE" inside "GE Profile"), the longer name wins.
const pickerRules = JSON.parse(await readFile(new URL("../tech-picker-data.local.json", import.meta.url), "utf8").catch(() => "{}"));
const escape = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const brandMatchers = Object.entries(pickerRules.tiers ?? {}).flatMap(([tier, t]) =>
  t.brands.flatMap((label) =>
    label
      .split("/")
      .map((x) => x.replace(/\(.*?\)/g, "").trim())
      .filter(Boolean)
      .map((name) => ({ tier, name, re: new RegExp(`(^|[^A-Za-z])${escape(name)}(?![A-Za-z])`, "i") }))
  )
);
function tiersIn(title) {
  const hits = brandMatchers
    .map((m) => ({ ...m, at: title.search(m.re) }))
    .filter((m) => m.at >= 0)
    .sort((a, b) => b.name.length - a.name.length);
  const taken = [];
  const tiers = new Set();
  for (const h of hits) {
    const start = h.at;
    const end = h.at + h.name.length + 1;
    if (taken.some(([s, e]) => start < e && end > s)) continue;
    taken.push([start, end]);
    tiers.add(h.tier);
  }
  return [...tiers];
}

// The Appliance and Brand job fields win over the title when they are filled in.
const fieldOf = (job, label) => {
  const f = (job?.customFields ?? []).find((x) => String(x.label ?? "").trim().toLowerCase() === label.toLowerCase());
  return String(f?.valueDropdown ?? f?.valueText ?? "").trim();
};
const tierOfBrand = (brand) =>
  Object.entries(pickerRules.tiers ?? {}).find(([, t]) => t.brands.some((b) => b.toLowerCase() === brand.toLowerCase()))?.[0];

const rows = [];
let after = null;
do {
  const d = await gql({ after, from: `${from}T05:00:00Z`, to: `${to}T05:00:00Z` });
  for (const v of d.visits.nodes) {
    const title = `${v.title ?? ""} ${v.job?.title ?? ""}`;
    rows.push({
      startAt: v.startAt,
      endAt: v.endAt,
      allDay: v.allDay,
      isComplete: v.isComplete,
      techs: (v.assignedUsers?.nodes ?? []).map((u) => u.name?.full).filter(Boolean),
      zip: (v.job?.property?.address?.postalCode ?? "").slice(0, 5),
      city: v.job?.property?.address?.city ?? "",
      anchor: /route anchor|internal anchor|home base|office parts pickup/i.test(title),
      // "RETURN" (in capitals) = the repair didn't hold and the tech has to go back.
      isReturn: /\bRETURN\b/.test(title),
      // Team rule: "Repair" in the visit title (outside notes) = repair visit, else diagnosis.
      isRepairVisit: /\brepair(s|ed|ing)?\b/i.test((v.title ?? "").replace(/\([^)]*\)|\[[^\]]*\]/g, " ")),
      partsInOffice: /part[s]?\s+in\s+office/i.test(title),
      warehouse: /warehouse/i.test(title),
      ...(() => {
        const applianceField = fieldOf(v.job, "Appliance");
        const brandField = fieldOf(v.job, "Brand");
        const brandTier = brandField ? tierOfBrand(brandField) : undefined;
        return {
          appliances: applianceField ? appliancesIn(applianceField.split(" - ")[0]) : appliancesIn(title),
          tiers: brandTier ? [brandTier] : tiersIn(title),
          fromFields: Boolean(applianceField || brandTier),
        };
      })(),
    });
  }
  after = d.visits.pageInfo.hasNextPage ? d.visits.pageInfo.endCursor : null;
  process.stdout.write(`\r${rows.length} visits…`);
} while (after);

await writeFile(OUT, JSON.stringify({ from, to, exportedAt: new Date().toISOString(), rows }, null, 1));
console.log(`\nSaved ${rows.length} visits to route-baseline.local.json`);
console.log(`${rows.filter((r) => r.fromFields).length} of them had the Appliance or Brand field filled in.`);

// Appliance counts per person (titles only; a visit can match more than one type).
const tally = {};
for (const r of rows) {
  if (r.anchor) continue;
  for (const tech of r.techs) {
    tally[tech] ??= {};
    for (const a of r.appliances.length ? r.appliances : ["not in title"]) tally[tech][a] = (tally[tech][a] ?? 0) + 1;
  }
}
console.log("\nAppliance types by person (from visit titles):");
for (const [tech, counts] of Object.entries(tally).sort()) {
  console.log(`  ${tech}: ${Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}`);
}
process.exit(0);
