// results-analysis (M §3.9, 10 §4.9): the Results analysis, written by claude-haiku-5-5, or the fallback the app
// sent when there is no key, the model refuses, fails, is slow, or writes something the rules refuse. One log line
// per request, holding only the outcome: never the input, the free text, the answers, the prompt or the reply.
import Anthropic from "@anthropic-ai/sdk";
import { accepts } from "./accept.ts";
import { callerOk, parseInput } from "./input.ts";
import { SYSTEM_PROMPT, userMessage } from "./prompt.ts";

const JSON_HEADERS = { "Content-Type": "application/json" };

function log(outcome: string): void {
  console.log(JSON.stringify({ fn: "results-analysis", outcome }));
}

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

/** Trimmed, and one pair of wrapping quotation marks taken off. */
function clean(text: string): string {
  const t = text.trim();
  const m = t.match(/^["“'‘](.*)["”'’]$/s);
  return (m ? m[1] : t).trim();
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    log("method");
    return reply(405, { error: "method_not_allowed" });
  }
  if (!callerOk(req.headers.get("Authorization"))) {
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

  try {
    const client = new Anthropic({ apiKey, timeout: 3500, maxRetries: 0 });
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
