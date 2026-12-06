// The claim and the session rules, over HTTP against the local stack's own auth server (review 18 M10).
// npm run check:auth (from good-partner/; part of check:all). Needs `supabase start` from the repo root, with Mailpit.
//
// check:db proves the triggers and policies in SQL, in the auth server's order as far as SQL can stand in for it. This
// runs the real requests: the claim mail, the code confirmed only on the guest's own arm (ruling 34, review 18-C1),
// the claiming session refused after it, a second guest's code taken, "Sign out of other devices", and an ended
// session's unexpired token reading nothing (review 18-I1). Every user it makes is deleted at the end. Local only: it
// refuses any API URL that is not this machine's.
import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { after, test } from "node:test";

const env = Object.fromEntries(
  execSync("supabase status -o env", { cwd: new URL("../..", import.meta.url).pathname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
    .split("\n")
    .filter((l) => l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")];
    }),
);
const { API_URL: API, ANON_KEY: ANON, SERVICE_ROLE_KEY: SERVICE, MAILPIT_URL: MAIL, DB_URL: DB } = env;
if (!/^https?:\/\/(127\.0\.0\.1|localhost)[:/]/.test(API ?? "")) throw new Error(`not the local stack: ${API}`);

const made = new Set();
const ts = Date.now();
const addr = (n) => `auth-check-${ts}-${n}@example.com`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const psql = (sql) => execSync(`psql "${DB}" -At -c ${JSON.stringify(sql)}`, { encoding: "utf8" }).trim();

async function json(res) {
  const t = await res.text();
  try {
    return JSON.parse(t);
  } catch {
    return t;
  }
}
async function auth(method, path, { bearer, body } = {}) {
  const headers = { apikey: ANON, "content-type": "application/json" };
  if (bearer) headers.authorization = `Bearer ${bearer}`;
  const res = await fetch(`${API}/auth/v1${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  return { status: res.status, json: await json(res) };
}
async function rest(method, path, bearer, body) {
  const res = await fetch(`${API}/rest/v1/${path}`, {
    method,
    headers: { apikey: ANON, authorization: `Bearer ${bearer}`, "content-type": "application/json", prefer: "return=representation" },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await json(res) };
}
async function guest() {
  const r = await auth("POST", "/signup", { body: { data: {} } });
  made.add(r.json.user.id);
  return { id: r.json.user.id, at: r.json.access_token, rt: r.json.refresh_token };
}
async function mail(to, n) {
  for (let i = 0; i < 40; i++) {
    const j = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`)).json();
    const list = (j.messages ?? []).sort((a, b) => (a.Created < b.Created ? -1 : 1));
    if (list.length >= n) {
      const full = await (await fetch(`${MAIL}/api/v1/message/${list[n - 1].ID}`)).json();
      const html = full.HTML ?? "";
      return { html, code: (html.match(/>\s*(\d{6})\s*</) ?? [])[1] ?? null };
    }
    await sleep(200);
  }
  throw new Error(`no mail ${n} to ${to}`);
}
const claim = (g, email) => auth("PUT", "/user", { bearer: g.at, body: { email } });
const arm = (g) => rest("POST", "rpc/arm_claim", g.at, {});
const verify = (email, token, bearer) => auth("POST", "/verify", { bearer, body: { type: "email_change", email, token } });
async function signInByCode(email, nth) {
  await sleep(1100); // the server's one-mail-a-second limit
  assert.equal((await auth("POST", "/otp", { body: { email, create_user: false } })).status, 200);
  const v = await auth("POST", "/verify", { body: { type: "email", email, token: (await mail(email, nth)).code } });
  return { at: v.json.access_token, rt: v.json.refresh_token };
}
const profiles = async (at) => (await rest("GET", "profiles?select=id", at)).json;
const snapshot = (id) =>
  psql(
    "select concat_ws('|', is_anonymous, coalesce(email, '-'), email_change, coalesce(email_confirmed_at::text, '-'), " +
      "(select count(*) from auth.sessions s where s.user_id = u.id), " +
      "(select count(*) from auth.refresh_tokens t where t.user_id = u.id::text and not t.revoked)) " +
      `from auth.users u where id = '${id}'`,
  );

after(async () => {
  for (const id of made) {
    await fetch(`${API}/auth/v1/admin/users/${id}`, { method: "DELETE", headers: { apikey: SERVICE, authorization: `Bearer ${SERVICE}` } });
  }
});

test("the claim: its mail has the code and no link; armed by its own session it confirms; the claiming session ends and reads nothing", async () => {
  const x = addr("x");
  const g = await guest();
  assert.equal((await profiles(g.at)).length, 1);
  assert.equal((await claim(g, x)).status, 200);
  const m = await mail(x, 1);
  assert.match(m.code ?? "", /^\d{6}$/);
  assert.doesNotMatch(m.html, /href=|\/verify/i);
  assert.equal((await arm(g)).status, 204);
  const v = await verify(x, m.code);
  assert.equal(v.status, 200);
  assert.equal(v.json.user.id, g.id);
  assert.equal(psql(`select count(*) from private.claim_arms where user_id = '${g.id}'`), "0", "the arm is spent");
  // The confirming session works; the claiming one is refused by the auth server and reads nothing from the database.
  assert.equal((await auth("GET", "/user", { bearer: v.json.access_token })).status, 200);
  assert.equal((await auth("GET", "/user", { bearer: g.at })).status, 403);
  assert.notEqual((await auth("POST", "/token?grant_type=refresh_token", { body: { refresh_token: g.rt } })).status, 200);
  assert.deepEqual(await profiles(g.at), []);
  assert.equal((await profiles(v.json.access_token)).length, 1);
});

test("a different address voids the first code", async () => {
  const g = await guest();
  await claim(g, addr("first"));
  const first = await mail(addr("first"), 1);
  await sleep(1100);
  await claim(g, addr("second"));
  await mail(addr("second"), 1);
  await arm(g);
  const stale = await verify(addr("first"), first.code);
  assert.equal(stale.status, 403);
  assert.equal(stale.json.error_code, "otp_expired");
});

test("two guests on one address: a code with no arm, or another guest's arm, confirms nothing and ends nothing (ruling 34)", async () => {
  const z = addr("shared");
  const a = await guest(), b = await guest();
  await claim(a, z);
  await sleep(300);
  await claim(b, z);
  const codeA = (await mail(z, 1)).code, codeB = (await mail(z, 2)).code;
  const before = [snapshot(a.id), snapshot(b.id)];
  for (const bearer of [undefined, b.at]) {
    const r = await verify(z, codeA, bearer);
    assert.equal(r.status, 500);
    assert.equal(r.json.msg ?? r.json.message, "Error confirm email"); // read by the app as a wrong code
  }
  assert.equal((await arm(b)).status, 204);
  assert.equal((await verify(z, codeA)).status, 500, "B's arm let A's code through");
  assert.deepEqual([snapshot(a.id), snapshot(b.id)], before, "a refused confirmation changed a guest");
  // B's own code, on B's arm: confirmed. A's, armed by A afterwards: taken (another account has the address).
  assert.equal((await verify(z, codeB)).status, 200);
  await arm(a);
  const taken = await verify(z, codeA);
  assert.equal(taken.status, 500);
  assert.match(taken.json.msg ?? taken.json.message, /users_email_partial_key/);
  assert.equal((await auth("GET", "/user", { bearer: a.at })).status, 200, "the losing guest stays signed in");
});

test("an arm thirty seconds old is refused; only a signed-in user with a pending claim can arm", async () => {
  const e = addr("stale");
  const g = await guest();
  await claim(g, e);
  const code = (await mail(e, 1)).code;
  await arm(g);
  psql(`update private.claim_arms set armed_at = now() - interval '31 seconds' where user_id = '${g.id}'`);
  assert.equal((await verify(e, code)).status, 500);
  await arm(g);
  assert.equal((await verify(e, code)).status, 200);
  assert.equal((await arm(await guest())).status, 400);
  assert.equal((await rest("POST", "rpc/arm_claim", ANON, {})).status, 401);
});

test("Sign out of other devices: the others are refused and their unexpired tokens read and write nothing; this one works", async () => {
  const x = addr("others");
  const g = await guest();
  await claim(g, x);
  const code = (await mail(x, 1)).code;
  await arm(g);
  await verify(x, code);
  const d2 = await signInByCode(x, 2), d3 = await signInByCode(x, 3);
  assert.equal((await profiles(d3.at)).length, 1);
  assert.equal((await auth("POST", "/logout?scope=others", { bearer: d2.at })).status, 204);
  assert.equal((await auth("GET", "/user", { bearer: d3.at })).status, 403);
  assert.deepEqual(await profiles(d3.at), []);
  assert.deepEqual((await rest("PATCH", `profiles?id=eq.${g.id}`, d3.at, { relationship_state: "thriving" })).json, []);
  assert.equal((await rest("POST", "rpc/delete_account", d3.at, {})).status, 403);
  assert.equal((await profiles(d2.at)).length, 1);
  assert.equal((await rest("PATCH", `profiles?id=eq.${g.id}`, d2.at, { relationship_state: "thriving" })).json.length, 1);
});
