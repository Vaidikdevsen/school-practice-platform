// Test students 201-230 for trying out the leaderboard and streaks (Class 10, section A).
//   node scripts/test-students.mjs           create them (skips any that already exist) and give them study activity
//   node scripts/test-students.mjs --remove  delete them again (their activity goes with them)
// Emails are test201@boardprep.local ... test230@boardprep.local, registration numbers 204 ... 233.
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the repo's .env. Prints no secrets.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const env = Object.fromEntries(
  readFileSync(join(root, ".env"), "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim().replace(/^["']|["']$/g, "")])
);
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

const NAMES = [
  "Aarav Sharma", "Ananya Iyer", "Vihaan Gupta", "Diya Patel", "Arjun Reddy", "Ishita Verma", "Kabir Singh", "Saanvi Nair",
  "Reyansh Joshi", "Myra Kapoor", "Advait Kulkarni", "Aditi Mishra", "Krishna Das", "Kavya Menon", "Shaurya Chauhan",
  "Riya Banerjee", "Atharv Pandey", "Anika Rao", "Dhruv Malhotra", "Tara Bhatt", "Rudra Tiwari", "Meera Pillai",
  "Ayaan Khan", "Navya Saxena", "Vivaan Mehta", "Sara Thomas", "Aryan Bose", "Nisha Chatterjee", "Ved Agarwal", "Pari Sinha",
];
// Reg. no. 201-203 already belong to three teacher accounts, so those three test students use 231-233 instead.
const people = NAMES.map((name, i) => ({ n: 201 + i < 204 ? 231 + i : 201 + i, name, email: `test${201 + i}@boardprep.local` }));

async function allUsers() {
  const out = [];
  for (let page = 1; page < 50; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    out.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return out;
}

const istDay = (daysAgo) => new Date(Date.now() + 5.5 * 3600e3 - daysAgo * 86400e3).toISOString().slice(0, 10);

if (process.argv.includes("--remove")) {
  const users = (await allUsers()).filter((u) => /^test2(0[1-9]|[12]\d|30)@boardprep\.local$/.test(u.email ?? ""));
  for (const u of users) {
    const { error } = await db.auth.admin.deleteUser(u.id);
    console.log(error ? `could not delete ${u.email}: ${error.message}` : `deleted ${u.email}`);
  }
  console.log(`removed ${users.length} test students`);
  process.exit(0);
}

const existing = new Map((await allUsers()).map((u) => [u.email?.toLowerCase(), u]));
let made = 0;
for (const p of people) {
  let user = existing.get(p.email);
  if (!user) {
    const { data, error } = await db.auth.admin.createUser({
      email: p.email,
      email_confirm: true,
      user_metadata: { full_name: p.name, reg_no: String(p.n), class_level: "10", section: "A" },
    });
    if (error) { console.log(`could not create ${p.email}: ${error.message}`); continue; }
    user = data.user;
    made++;
  }
  p.id = user.id;
  // make sure the profile row says what we want even if the trigger used defaults
  await db.from("profiles").update({ full_name: p.name, reg_no: String(p.n), role: "student", class_level: 10, section: "A" }).eq("id", p.id);
}
console.log(`created ${made}; ${people.filter((p) => p.id).length} of ${people.length} test students exist now`);

// Study activity so they rank differently: student i has a streak of (30 - i) % 12 days ending today or yesterday,
// plus a few older active days. The first ones get the longest streaks and the most points.
const activity = [];
const time = [];
people.forEach((p, i) => {
  if (!p.id) return;
  const streak = (30 - i) % 12;
  const endsYesterday = i % 4 === 3;
  const days = new Set();
  for (let d = 0; d < streak; d++) days.add((endsYesterday ? 1 : 0) + d);
  for (let k = 0; k < (i % 5) + 2; k++) days.add(14 + k * 3);
  for (const d of days) {
    activity.push({ student_id: p.id, kind: d % 2 ? "paper" : "revision", item_key: `test-seed-${d}`, activity_date: istDay(d) });
    time.push({ student_id: p.id, activity_date: istDay(d), seconds: 900 + ((i * 37 + d * 11) % 1500) });
  }
});
const a = await db.from("study_activity").upsert(activity, { onConflict: "student_id,kind,item_key,activity_date", ignoreDuplicates: true });
console.log(a.error ? `study activity not added: ${a.error.message}` : `study activity rows: ${activity.length}`);
const t = await db.from("study_time").upsert(time, { onConflict: "student_id,activity_date" });
console.log(t.error ? `study time not added (run database/migrations/study_time.sql first): ${t.error.message}` : `study time rows: ${time.length}`);
