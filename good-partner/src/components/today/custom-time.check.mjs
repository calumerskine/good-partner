// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/today/custom-time.check.mjs
// The Custom page's bounds (07 §5.4, with spec review note 6: a retyped held time is still a valid time).
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clockValue,
  customAccepts,
  customChosen,
  customStart,
  onNextDate,
} from "./custom-time.ts";

process.env.TZ = "Pacific/Chatham";

const at = (iso) => Date.parse(`${iso}:00Z`);

test("the stepper starts half an hour out, up to the next quarter hour", () => {
  assert.equal(customStart(at("2026-12-05T10:07")), at("2026-12-05T10:45"));
  assert.equal(customStart(at("2026-12-05T10:15")), at("2026-12-05T10:45"));
  assert.equal(customStart(at("2026-12-05T23:50")), at("2026-12-06T00:30"));
});

test("a typed time: refused when it is not a time or falls past the end, taken otherwise", () => {
  const now = at("2026-12-05T10:15");
  const end = at("2026-12-06T08:45");
  assert.equal(customAccepts({ typed: "2500", now, end }), false);
  assert.equal(customAccepts({ typed: "0900", now, end }), false);
  assert.equal(customAccepts({ typed: "1830", now, end }), true);
  assert.equal(customAccepts({ typed: "0030", now, end }), true);
  // The time already held is still a time it takes.
  assert.equal(customAccepts({ typed: "1045", now, end }), true);
});

test("the next calendar date", () => {
  assert.equal(
    onNextDate(at("2026-12-06T00:30"), at("2026-12-05T22:00")),
    true,
  );
  assert.equal(
    onNextDate(at("2026-12-05T23:30"), at("2026-12-05T22:00")),
    false,
  );
});

test("the stepper's clock reading", () => {
  assert.equal(clockValue(at("2026-12-05T09:05")), "09:05");
  assert.equal(clockValue(at("2026-12-05T18:30")), "18:30");
});

test("the button follows the time being typed, and only a time the sheet takes", () => {
  const now = at("2026-12-05T10:15");
  const end = at("2026-12-06T08:45");
  const held = at("2026-12-05T10:45");
  assert.equal(customChosen({ draft: null, held, now, end }), held);
  assert.equal(
    customChosen({ draft: "19:30", held, now, end }),
    at("2026-12-05T19:30"),
  );
  assert.equal(
    customChosen({ draft: "00:30", held, now, end }),
    at("2026-12-06T00:30"),
  );
  assert.equal(customChosen({ draft: "09:00", held, now, end }), held);
});
