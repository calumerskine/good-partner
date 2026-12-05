/* global process, console, fetch, setTimeout */
// S3b's spike (10 §4.1): what does updateUser({ email }) return for a guest when the address already has an
// account? Local stack only. Run from good-partner/: node src/components/onboarding/account/spike/email-taken.mjs
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  execSync("supabase status -o env", { cwd: new URL("../../../../../../", import.meta.url).pathname, encoding: "utf8" })
    .split("\n")
    .map((l) => l.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);
const API_URL = env.API_URL ?? "";
const ANON_KEY = env.ANON_KEY ?? "";
const MAIL_URL = env.MAILPIT_URL ?? env.INBUCKET_URL ?? "http://127.0.0.1:54324";
if (!/127\.0\.0\.1|localhost/.test(API_URL)) {
  console.error(`refusing: API_URL ${API_URL} is not local`);
  process.exit(1);
}

const stamp = Date.now();
const addr = (n) => `spike-${stamp}-${n}@example.com`;
const client = () => createClient(API_URL, ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Tokens and ids out; the shape and the error kept. */
function redact(v) {
  if (Array.isArray(v)) return v.map(redact);
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v)) {
      if (/token|^id$|^sub$|identity_id|user_id|provider_id/.test(k)) o[k] = x ? "<redacted>" : x;
      else o[k] = redact(x);
    }
    return o;
  }
  return v;
}
function brief(user) {
  if (!user) return null;
  const { email, new_email, is_anonymous, email_confirmed_at, app_metadata } = user;
  return { email, new_email, is_anonymous, email_confirmed_at: email_confirmed_at ? "<set>" : null, app_metadata };
}
function print(step, what, res) {
  const error = res?.error ? { status: res.error.status, code: res.error.code, message: res.error.message } : null;
  console.log(`\n## ${step}. ${what}`);
  console.log(JSON.stringify(redact({ data: res?.data?.user ? { user: brief(res.data.user) } : res?.data ?? null, error }), null, 2));
}

async function mailsTo(address) {
  const r = await fetch(`${MAIL_URL}/api/v1/search?query=${encodeURIComponent(`to:"${address}"`)}`);
  const j = await r.json();
  return j.messages ?? [];
}
async function codeIn(address, nth = 0) {
  for (let i = 0; i < 20; i++) {
    const ms = await mailsTo(address);
    if (ms.length > nth) {
      // Mailpit lists newest first.
      const m = ms[ms.length - 1 - nth];
      const full = await (await fetch(`${MAIL_URL}/api/v1/message/${m.ID}`)).json();
      const code = (full.Text ?? "").match(/\b(\d{6})\b/)?.[1] ?? null;
      return { subject: m.Subject, code };
    }
    await sleep(250);
  }
  return null;
}

const taken = addr("taken");
const fresh = addr("fresh");
const unknown = addr("unknown");

// 1: the existing account. Confirmations are on locally (F1), so it is confirmed by its code.
const a = client();
print(1, `A: signUp(${taken})`, await a.auth.signUp({ email: taken, password: `pw-${stamp}-x` }));
const signupMail = await codeIn(taken);
print("1b", "A: verifyOtp(signup code) confirms it", await a.auth.verifyOtp({ email: taken, token: signupMail?.code ?? "", type: "signup" }));
const mailsBefore = (await mailsTo(taken)).length;

// 2: the answer.
const b = client();
print("2a", "B: signInAnonymously()", await b.auth.signInAnonymously());
print(2, `B: updateUser({ email: taken })`, await b.auth.updateUser({ email: taken }, { emailRedirectTo: "goodpartner://" }));

// 3: case.
const b3 = client();
await b3.auth.signInAnonymously();
print(3, "B': updateUser({ email: TAKEN upper-cased })", await b3.auth.updateUser({ email: taken.toUpperCase() }, { emailRedirectTo: "goodpartner://" }));

// 4: a claimed guest.
const c = client();
await c.auth.signInAnonymously();
print(4, `C: updateUser({ email: fresh })`, await c.auth.updateUser({ email: fresh }, { emailRedirectTo: "goodpartner://" }));
print("4b", "C: getUser() after the claim", await c.auth.getUser());

// 5: the mail.
await sleep(800);
const mailsAfter = (await mailsTo(taken)).length;
const claimMail = await codeIn(fresh);
console.log("\n## 5. Mail");
console.log(JSON.stringify({ mailsToTakenFromSteps2and3: mailsAfter - mailsBefore, claimMail }, null, 2));

// 10 (review B row 6): resend the claim mail by address alone.
// After max_frequency (1s locally), so a refusal is not the rate limit.
await sleep(2500);
print(10, "C: resend({ type: 'email_change', email: fresh })", await c.auth.resend({ type: "email_change", email: fresh, options: { emailRedirectTo: "goodpartner://" } }));
await sleep(800);
const claimMails = await mailsTo(fresh);
console.log(JSON.stringify({ mailsToFreshAfterResend: claimMails.length }, null, 2));
// 10b: the fallback, updateUser again under the session.
await sleep(2500);
print("10b", "C: updateUser({ email: fresh }) again", await c.auth.updateUser({ email: fresh }, { emailRedirectTo: "goodpartner://" }));
await sleep(800);
console.log(JSON.stringify({ mailsToFreshAfterSecondUpdate: (await mailsTo(fresh)).length }, null, 2));

// 6: confirm the claim by code (the newest mail's code).
const newest = await codeIn(fresh, (await mailsTo(fresh)).length - 1);
print(6, "C: verifyOtp({ email: fresh, token, type: 'email_change' })", await c.auth.verifyOtp({ email: fresh, token: newest?.code ?? "", type: "email_change" }));

// 7: sign in to the taken account by code.
const d = client();
const aUser = (await a.auth.getUser()).data.user;
print(7, "D: signInWithOtp({ email: taken, shouldCreateUser: false })", await d.auth.signInWithOtp({ email: taken, options: { shouldCreateUser: false, emailRedirectTo: "goodpartner://" } }));
const signInMail = await codeIn(taken, (await mailsTo(taken)).length - 1);
const v7 = await d.auth.verifyOtp({ email: taken, token: signInMail?.code ?? "", type: "email" });
print("7b", `D: verifyOtp(type 'email'), subject "${signInMail?.subject}"`, v7);
console.log(JSON.stringify({ sameUserAsStep1: !!aUser && v7.data?.user?.id === aUser.id }, null, 2));

// 8: no account.
print(8, "D: signInWithOtp({ email: unknown, shouldCreateUser: false })", await client().auth.signInWithOtp({ email: unknown, options: { shouldCreateUser: false } }));

// 9: wrong code.
print(9, "D: verifyOtp(000000)", await client().auth.verifyOtp({ email: taken, token: "000000", type: "email" }));
