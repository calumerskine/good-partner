// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/today/source-forms.check.mjs
// Ported from master:good-partner/src/utils/action/source-forms.check.mjs, unchanged but for its path.
import assert from "node:assert/strict";
import test from "node:test";
import {
  sourceCitations,
  sourceShortForms,
  sourcesLine,
} from "./source-forms.ts";

test("keeps each segment up to and including its first (yyyy)", () => {
  assert.deepEqual(
    sourceShortForms(
      "Gottman & DeClaire (2001), The Relationship Cure; Misra et al. (2016), Environment…",
    ),
    ["Gottman & DeClaire (2001)", "Misra et al. (2016)"],
  );
  assert.deepEqual(sourceShortForms("Pennebaker (1997), Opening Up on…"), [
    "Pennebaker (1997)",
  ]);
});

test("cuts a year-bearing segment at the year even with no comma after it", () => {
  assert.deepEqual(
    sourceShortForms("Gottman (1999) on rituals of connection"),
    ["Gottman (1999)"],
  );
});

test("a segment with no year is cut at its first comma, else kept whole", () => {
  assert.deepEqual(sourceShortForms("Stafford, Maintaining LDRs"), [
    "Stafford",
  ]);
  assert.deepEqual(sourceShortForms("Stafford"), ["Stafford"]);
});

test("empty, blank and missing input gives none; empty segments are dropped", () => {
  assert.deepEqual(sourceShortForms(""), []);
  assert.deepEqual(sourceShortForms("  ;  ; "), []);
  assert.deepEqual(sourceShortForms(undefined), []);
  assert.deepEqual(sourceShortForms("A (2001);; B (2002);"), [
    "A (2001)",
    "B (2002)",
  ]);
});

const copy = { line: "From {source}", more: "+{n}" };

// The card back draws the first citation whole and lets it wrap, then the count of the rest in bold
// (`actionCardR1`, parts.js: `a.src.split(";")[0]` and `<b>+n</b>`; screen review today m-3).
test("sourcesLine: the first citation whole, then +n for the rest, apart", () => {
  assert.deepEqual(sourcesLine("A (2001), x; B (2002), y; C (2003)", copy), {
    line: "From A (2001), x",
    more: "+2",
  });
  assert.deepEqual(
    sourcesLine("Gottman & Silver (1999) on maintaining positive interactions during conflict; B (2002)", copy),
    { line: "From Gottman & Silver (1999) on maintaining positive interactions during conflict", more: "+1" },
  );
  assert.deepEqual(sourcesLine("A (2001), x", copy), { line: "From A (2001), x", more: undefined });
});

test('sourcesLine: nothing to cite means no line, never "From "', () => {
  assert.equal(sourcesLine("", copy), undefined);
  assert.equal(sourcesLine(undefined, copy), undefined);
  assert.equal(sourcesLine(" ; ", copy), undefined);
});

test("sourcesLine: a citation is inserted as written, never as a replacement pattern", () => {
  assert.deepEqual(sourcesLine("Smith $& Jones (2001), x", copy), {
    line: "From Smith $& Jones (2001), x",
    more: undefined,
  });
  assert.deepEqual(sourcesLine("A $' (2001); B $` (2002)", copy), {
    line: "From A $' (2001)",
    more: "+1",
  });
});

test("sourceCitations: the full citations, trimmed, blanks dropped", () => {
  assert.deepEqual(sourceCitations(" A (2001), x ;; B (2002), y; "), [
    "A (2001), x",
    "B (2002), y",
  ]);
  assert.deepEqual(sourceCitations(undefined), []);
  assert.deepEqual(sourceCitations(""), []);
});
