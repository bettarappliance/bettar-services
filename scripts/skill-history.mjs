// Compares each technician's completed visits with the tech picker rules.
//
// Reads route-baseline.local.json (from scripts/route-baseline.mjs) and
// tech-picker-data.local.json. Both stay on this computer; nothing is uploaded.
//
// Usage (from the repo root):
//   node scripts/skill-history.mjs

import { readFile } from "node:fs/promises";

const load = async (name) => JSON.parse(await readFile(new URL(`../${name}`, import.meta.url), "utf8"));
const { rows, from, to } = await load("route-baseline.local.json");
const rules = await load("tech-picker-data.local.json");

const SKILL_OF = {
  cooking: "oven",
  refrigeration: "ref",
  dishwasher: "dw",
  washer: "washer",
  dryer: "dryer",
  disposerCompactor: "other",
};
const MIN_SOLO = 3; // solo completed visits before history counts as "does it"

const techFor = (jobberName) => {
  const first = jobberName.split(/[\s-]/)[0].toLowerCase();
  return rules.techs.find((t) => t.name.split(" ")[0].toLowerCase() === first);
};

// stats[techId][skill][tier] = { solo, paired, returns, open }
const stats = {};
let untagged = 0;
for (const r of rows) {
  if (r.anchor || r.warehouse || !r.appliances) continue;
  if (!r.appliances.length) {
    untagged++;
    continue;
  }
  const tiers = r.tiers?.length ? r.tiers : ["brand not in title"];
  for (const name of r.techs) {
    const tech = techFor(name);
    if (!tech || tech.handyman) continue;
    for (const a of r.appliances) {
      const skill = SKILL_OF[a];
      for (const tier of tiers) {
        const cell = (((stats[tech.id] ??= {})[skill] ??= {})[tier] ??= { solo: 0, paired: 0, returns: 0, open: 0 });
        if (!r.isComplete) cell.open++;
        else if (r.techs.length > 1) cell.paired++;
        else cell.solo++;
        if (r.isReturn) cell.returns++;
      }
    }
  }
}

const skillName = (s) => rules.applianceNames?.[s] ?? s;
const tierName = (t) => rules.tiers?.[t]?.label ?? t;
const allowed = (tech, skill, tier) =>
  tech.skills.includes(skill) &&
  (tier === "brand not in title" ||
    (tech.tiers.includes(tier) && (!tech.tierSkillLimits?.[tier] || tech.tierSkillLimits[tier].includes(skill))));

console.log(`Visits ${from} to ${to}. Counts: solo completed / completed with a partner / RETURNs (repair didn't hold) / not completed.`);
console.log(`${untagged} visits had no appliance in the title and are left out.\n`);

for (const tech of rules.techs.filter((t) => !t.handyman)) {
  console.log(`== ${tech.name} ==`);
  const mine = stats[tech.id] ?? {};
  const mismatches = [];
  for (const [skill, byTier] of Object.entries(mine)) {
    for (const [tier, c] of Object.entries(byTier).sort((a, b) => b[1].solo - a[1].solo)) {
      const ok = allowed(tech, skill, tier);
      console.log(
        `  ${skillName(skill)}, ${tierName(tier)}: ${c.solo} / ${c.paired} / ${c.returns} / ${c.open}${ok ? "" : "   <- picker says no"}`
      );
      if (!ok && c.solo >= MIN_SOLO) mismatches.push(`did ${c.solo} solo ${skillName(skill)} (${tierName(tier)}) but the picker rules them out`);
    }
  }
  for (const skill of tech.skills) {
    if (!mine[skill]) mismatches.push(`picker allows ${skillName(skill)} but no visits found in this period`);
  }
  if (!Object.keys(mine).length) console.log("  no tagged visits");
  for (const m of mismatches) console.log(`  CHECK: ${m}`);
  console.log("");
}
process.exit(0);
