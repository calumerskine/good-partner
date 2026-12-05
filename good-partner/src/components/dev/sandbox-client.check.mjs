// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/dev/sandbox-client.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { MutationObserver, QueryObserver } from "@tanstack/query-core";
import { COPY_FALLBACK } from "../../constants/copy/generated.ts";
import { createSandboxClient, failed, pending, SANDBOX_KEYS } from "./sandbox-client.ts";

const tick = () => new Promise((r) => setTimeout(r, 20));

const KEYS = SANDBOX_KEYS;
const run = { id: "fixture-run-1", status: "active" };
const fixture = { userId: "fixture-user", profile: { id: "fixture-user" }, runs: [run], completions: [{ id: "c1" }], days: [{ runId: run.id, dayKey: "2026-12-02" }, { runId: "other" }], swaps: [], events: [] };
const content = { copy: COPY_FALLBACK, programs: [{ programId: 2 }], actions: { a: {} }, sequences: { 2: [{ profile: "canonical" }] }, config: { scoreSteps: {} }, onboarding: { questions: [] } };

test("sandbox: F1's and F3's keys read back what was seeded", () => {
  const qc = createSandboxClient(fixture, content);
  assert.equal(qc.getQueryData(KEYS.copy), COPY_FALLBACK);
  assert.deepEqual(qc.getQueryData(KEYS.programs), content.programs);
  assert.deepEqual(qc.getQueryData(KEYS.actions), content.actions);
  assert.deepEqual(qc.getQueryData(KEYS.appConfig), content.config);
  assert.deepEqual(qc.getQueryData(KEYS.onboarding), content.onboarding);
  assert.deepEqual(qc.getQueryData(KEYS.sequences(2)), content.sequences[2]);
  assert.deepEqual(qc.getQueryData(KEYS.profile("fixture-user")), fixture.profile);
  assert.deepEqual(qc.getQueryData(KEYS.runs("fixture-user")), fixture.runs);
  assert.deepEqual(qc.getQueryData(KEYS.completions("fixture-user")), fixture.completions);
  assert.deepEqual(qc.getQueryData(KEYS.events("fixture-user")), []);
  assert.deepEqual(qc.getQueryData(KEYS.days(run.id)), [fixture.days[0]]);
  assert.deepEqual(qc.getQueryData(KEYS.swaps(run.id)), []);
});
test("sandbox: nothing unseeded is fetched", async () => {
  const qc = createSandboxClient(fixture, content);
  let fetched = 0;
  const o = new QueryObserver(qc, { queryKey: ["db", "something"], queryFn: async () => { fetched++; return "real"; } });
  const unsub = o.subscribe(() => {});
  await tick();
  assert.equal(fetched, 0);
  unsub();
});
test("sandbox: a hook that passes its own enabled and queryFn still fetches nothing, seeded or not", async () => {
  const qc = createSandboxClient(fixture, content);
  let fetched = 0;
  const queryFn = async () => {
    fetched++;
    return "real";
  };
  const seeded = new QueryObserver(qc, { queryKey: KEYS.runs("fixture-user"), queryFn, enabled: true, staleTime: 0 });
  const unseeded = new QueryObserver(qc, { queryKey: KEYS.customerInfo, queryFn, enabled: true });
  const a = seeded.subscribe(() => {});
  const b = unseeded.subscribe(() => {});
  await qc.invalidateQueries({ queryKey: ["db"] });
  await qc.refetchQueries();
  await assert.rejects(qc.fetchQuery({ queryKey: ["db", "other"], queryFn, staleTime: 0 }), /nothing fetches/);
  await tick();
  assert.equal(fetched, 0);
  assert.deepEqual(qc.getQueryData(KEYS.runs("fixture-user")), fixture.runs);
  a();
  b();
});
test("sandbox: the store's two queries are seeded with null", () => {
  const qc = createSandboxClient(fixture, content);
  assert.equal(qc.getQueryData(KEYS.customerInfo), null);
  assert.equal(qc.getQueryData(KEYS.offerings), null);
});
test("sandbox: a mutation throws before it writes", async () => {
  const qc = createSandboxClient(fixture, content);
  let wrote = false;
  const m = new MutationObserver(qc, { mutationFn: async () => { wrote = true; } });
  await m.mutate().catch(() => {});
  assert.equal(wrote, false);
});
test("sandbox: pending and failed put a key in the state they name", async () => {
  const qc = createSandboxClient(fixture, content);
  pending(qc, KEYS.copy);
  await tick();
  assert.equal(qc.getQueryState(KEYS.copy).status, "pending");
  failed(qc, ["e"]);
  await tick();
  assert.equal(qc.getQueryState(["e"]).status, "error");
});
test("sandbox: the keys above are the ones F1 and F3 declare", () => {
  const src = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
  const want = [
    ["../../utils/sanity/api/copy.ts", "['sanity', 'copy']"],
    ["../../utils/sanity/api/programs.ts", "['sanity', 'programs']"],
    ["../../utils/sanity/api/actions.ts", "['sanity', 'actions']"],
    ["../../utils/sanity/api/app-config.ts", "['sanity', 'app-config']"],
    ["../../utils/sanity/api/onboarding.ts", "['sanity', 'onboarding']"],
    ["../../utils/sanity/api/sequences.ts", "['sanity', 'sequences', programId]"],
    ["../../utils/supabase/api/profile.ts", "['db', 'profile', userId]"],
    ["../../utils/supabase/api/runs.ts", "['db', 'runs', userId]"],
    ["../../utils/supabase/api/completions.ts", "['db', 'completions', userId]"],
    ["../../utils/supabase/api/event-queue.ts", "['db', 'events', userId]"],
    ["../../utils/supabase/api/days.ts", "['db', 'days', runId]"],
    ["../../utils/supabase/api/swaps.ts", "['db', 'swaps', runId]"],
    ["../../hooks/query-keys.ts", '["revenuecat", "customer-info"]'],
    ["../../hooks/query-keys.ts", '["revenuecat", "offerings"]'],
  ];
  for (const [file, key] of want) assert.ok(src(file).includes(key), `${file} declares ${key}`);
});
