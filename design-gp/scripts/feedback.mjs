// The lab feedback pipeline's hands: pull a lab's notes into the repo, answer one, close some.
// What to do with them once pulled is docs/lab-feedback/README.md.
//
//   node scripts/feedback.mjs pull <lab>
//       writes docs/lab-feedback/<lab>/inbox.json (the notes as stored) and digest.md (the same, to read)
//   node scripts/feedback.mjs reply <lab> <id> "<text>" [--as <name>]
//       a reply on the thread; the reviewer sees it on the pin
//   node scripts/feedback.mjs resolve <lab> <id>[,<id>…] --note "<what changed>" [--ref "<commit or spec §>"]
//                                     [--status addressed|declined] [--as <name>]
//       closes threads; the pin turns to a tick that carries the note. The reviewer can reopen it.
//
// Reads FEEDBACK_KEY (and FEEDBACK_URL, default the live site) from the environment or design-gp/.env.local
// (`vercel env pull design-gp/.env.local` from the repo root). --local talks to http://localhost:3000, --url to
// anywhere else. From design-gp/ this is also `npm run feedback -- pull <lab>`.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { digest } from "../src/lib/feedback/digest.mjs";

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, "..", "..");
const envFile = join(HERE, "..", ".env.local");
if (existsSync(envFile)) process.loadEnvFile(envFile);

const argv = process.argv.slice(2), flags = {}, args = [];
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith("--")) args.push(argv[i]);
  else if (argv[i] === "--local") flags.local = true;
  else flags[argv[i].slice(2)] = argv[++i];
}
const die = (message) => { console.error(`feedback: ${message}`); process.exit(1); };
const [command, lab, ...rest] = args;
if (!["pull", "reply", "resolve"].includes(command) || !lab) die("usage: feedback.mjs pull|reply|resolve <lab> …   (see the top of this file)");

const URL_ = (flags.local ? "http://localhost:3000" : flags.url ?? process.env.FEEDBACK_URL ?? "https://good-partner-ds.vercel.app").replace(/\/$/, "");
const KEY = process.env.FEEDBACK_KEY;
if (!KEY) die("FEEDBACK_KEY is not set. Run `vercel env pull design-gp/.env.local` from the repo root, or export it.");

async function api(method, { query = "", body } = {}) {
  let res;
  try { res = await fetch(`${URL_}/api/feedback${query}`, { method, headers: { "x-feedback-key": KEY, ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify({ lab, ...body }) : undefined }); }
  catch (e) { die(`${URL_} did not answer (${e.cause?.code ?? e.message})`); }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) die(`${method} ${res.status} from ${URL_}: ${out.error ?? "no reason given"}`);
  return out;
}

if (command === "pull") {
  const { comments } = await api("GET", { query: `?lab=${lab}` });
  const dir = join(ROOT, "docs", "lab-feedback", lab), inbox = join(dir, "inbox.json");
  const previous = existsSync(inbox) ? JSON.parse(readFileSync(inbox, "utf8")).comments : [];
  const previousIds = previous.map((c) => c.id), doc = { v: 1, lab, comments };
  mkdirSync(dir, { recursive: true });
  writeFileSync(inbox, JSON.stringify(doc, null, 2) + "\n");
  writeFileSync(join(dir, "digest.md"), digest(doc, { url: URL_, pulledAt: new Date().toISOString(), previousIds }));
  const roots = comments.filter((c) => !c.parent), seen = new Set(previousIds);
  const signoff = (c) => c.verdict === "agreed" && c.anchor.kind === "sec" && c.anchor.key === "signoff";
  console.log(`feedback: ${lab} from ${URL_}`);
  console.log(`  ${roots.filter((c) => c.status === "open" && !signoff(c)).length} open, ${roots.filter(signoff).length} sign-offs, ${roots.filter((c) => c.status !== "open").length} closed; ${comments.filter((c) => !seen.has(c.id)).length} notes or replies new since the last pull`);
  console.log(`  ${relative(process.cwd(), join(dir, "digest.md"))}`);
}

if (command === "reply") {
  const [id, ...text] = rest;
  if (!id || !text.length) die('usage: feedback.mjs reply <lab> <id> "<text>" [--as <name>]');
  const { comment } = await api("POST", { body: { author: flags.as ?? "Claude", body: text.join(" "), parent: id } });
  console.log(`feedback: replied on ${id} as ${comment.author} (${comment.id})`);
}

if (command === "resolve") {
  const ids = (rest[0] ?? "").split(",").filter(Boolean), status = flags.status ?? "addressed";
  if (!ids.length || !flags.note) die('usage: feedback.mjs resolve <lab> <id>[,<id>…] --note "<what changed>" [--ref "<commit or spec §>"] [--status addressed|declined]');
  for (const id of ids) {
    await api("PATCH", { body: { id, status, resolution: { by: flags.as ?? "Claude", note: flags.note, ref: flags.ref ?? "" } } });
    console.log(`feedback: ${id} ${status}`);
  }
}
