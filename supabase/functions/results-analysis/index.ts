// results-analysis (M §3.9, 10 §4.9): the Results analysis, written by claude-haiku-5-5, or the fallback the app
// sent when there is no key, the model refuses, fails, is slow, or writes something the rules refuse. One log line
// per request, holding only the outcome: never the input, the free text, the answers, the prompt or the reply.
import Anthropic from "@anthropic-ai/sdk";
import { accepts } from "./accept.ts";
import { ALL_PER_DAY, ASIDE_MS, modelTimeLeft, PER_USER_PER_DAY, slotOf, verifiedOf } from "./cap.ts";
import { callerOf, parseInput } from "./input.ts";
import { SYSTEM_PROMPT, userMessage } from "./prompt.ts";

const JSON_HEADERS = { "Content-Type": "application/json" };

function log(outcome: string): void {
  console.log(JSON.stringify({ fn: "results-analysis", outcome }));
}

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

/** A JSON request with a deadline: its status and body, or status 0 when it could not be made or read. */
async function ask(url: string, init: RequestInit): Promise<{ status: number; body: unknown }> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ASIDE_MS) });
    const body: unknown = await res.json().catch(() => null);
    return { status: res.status, body };
  } catch {
    return { status: 0, body: null };
  }
}

/** Trimmed, and one pair of wrapping quotation marks taken off. */
function clean(text: string): string {
  const t = text.trim();
  const m = t.match(/^["“'‘](.*)["”'’]$/s);
  return (m ? m[1] : t).trim();
}

Deno.serve(async (req) => {
  const start = Date.now();
  if (req.method !== "POST") {
    log("method");
    return reply(405, { error: "method_not_allowed" });
  }
  const caller = callerOf(req.headers.get("Authorization"));
  if (!caller) {
    log("unauthorized");
    return reply(401, { error: "unauthorized" });
  }
  let body: unknown = null;
  try {
    body = await req.json();
  } catch {
    body = null;
  }
  const input = parseInput(body);
  if (!input) {
    log("bad_input");
    return reply(400, { error: "bad_input" });
  }
  const fallback = { text: input.fallback, fallback: true };

  const apiKey = Deno.env.get("ANTHROPIC_API_KEY");
  if (!apiKey) {
    log("nokey");
    return reply(200, fallback);
  }

  // Whose token this is, asked of the auth server (code review 10, finding 8): the function does not rest on the
  // gateway's `verify_jwt` alone. Then one of the day's model calls (ruling 18, finding 2): the count is the
  // database's, and a count that cannot be read is no call.
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceKey) {
    log("cap:unread");
    return reply(200, fallback);
  }
  const who = await ask(`${url}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: `Bearer ${caller.token}` } });
  const verified = verifiedOf(who.status, who.body, caller.sub);
  if (verified === "refused") {
    log("unauthorized");
    return reply(401, { error: "unauthorized" });
  }
  if (verified === "unknown") {
    log("verify:unknown");
    return reply(200, fallback);
  }
  // Too little of the budget left for a model call worth making: answer now, before a call is counted (N4).
  if (modelTimeLeft(Date.now() - start, ASIDE_MS) === null) {
    log("late");
    return reply(200, fallback);
  }
  const taken = await ask(`${url}/rest/v1/rpc/take_analysis_call`, {
    method: "POST",
    headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_user: caller.sub, p_per_user: PER_USER_PER_DAY, p_all: ALL_PER_DAY }),
  });
  const slot = slotOf(taken.status, taken.body);
  if (slot !== "granted") {
    log(slot === "capped" ? "capped" : "cap:unread");
    return reply(200, fallback);
  }

  const timeout = modelTimeLeft(Date.now() - start);
  if (timeout === null) {
    log("late");
    return reply(200, fallback);
  }

  try {
    const client = new Anthropic({ apiKey, timeout, maxRetries: 0 });
    const message = await client.messages.create({
      model: "claude-haiku-5-5",
      max_tokens: 300,
      thinking: { type: "disabled" },
      output_config: { effort: "low" },
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: userMessage(input) }],
    });
    if (message.stop_reason !== "end_turn") {
      log(message.stop_reason === "refusal" ? "refusal" : `stop:${message.stop_reason}`);
      return reply(200, fallback);
    }
    const text = clean(message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join(""));
    if (!accepts(text, input.programNames)) {
      log("rejected");
      return reply(200, fallback);
    }
    log("model");
    return reply(200, { text, fallback: false });
  } catch (e) {
    const status = e instanceof Anthropic.APIError && typeof e.status === "number" ? String(e.status) : e instanceof Error ? e.name : "unknown";
    log(`error:${status}`);
    return reply(200, fallback);
  }
});
