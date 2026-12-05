// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/stage-tile-look.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { tileLook } from "./stage-tile-look.ts";

const STATES = ["done", "current", "later"];

test("on Today every tile is a piece on a 6 slab, and only a done one with a handler presses", () => {
  for (const state of STATES) {
    const look = tileLook("today", state, false);
    assert.equal(look.kind, "inert", state);
    assert.equal(look.depth, "control", state);
    assert.equal(look.face, 54, state);
    assert.equal(look.radius, "card", state);
    assert.equal(look.role, "image", state);
    assert.equal(look.lift, 0, state);
  }
  assert.equal(tileLook("today", "done", true).kind, "pressable");
  assert.equal(tileLook("today", "done", true).role, "button");
  assert.equal(tileLook("today", "current", true).kind, "inert", "the current tile never presses");
  assert.equal(tileLook("today", "later", true).kind, "inert", "a later tile never presses");
});

test("the families and glyphs: mint check, lavender number ringed, quiet later", () => {
  assert.deepEqual(
    STATES.map((s) => [tileLook("today", s, false).family, tileLook("today", s, false).tone, tileLook("today", s, false).glyph, tileLook("today", s, false).ring]),
    [["done", "solid", "check", false], ["action", "solid", "tileNumberLg", true], ["neutral", "soft", "tileNumberLgLater", false]],
  );
});

test("on the program screen: done presses on a 4 slab, current is a flat piece ringed, later is a flat block", () => {
  assert.deepEqual(tileLook("program", "done", true), { kind: "pressable", family: "done", tone: "solid", depth: "sm", radius: "tile", face: 56, glyph: "check", ring: false, role: "button", lift: 0 });
  assert.equal(tileLook("program", "done", false).kind, "static");
  assert.equal(tileLook("program", "done", false).lift, 4, "a static done tile lines up with a pressable one");
  const current = tileLook("program", "current", true);
  assert.equal(current.kind, "static"); assert.equal(current.ring, true); assert.equal(current.glyph, "tileNumber"); assert.equal(current.lift, 4);
  const later = tileLook("program", "later", true);
  assert.equal(later.kind, "flat"); assert.equal(later.glyph, "tileNumberFlat"); assert.equal(later.family, null); assert.equal(later.lift, 4);
});

test("every face on one row sits on the same floor", () => {
  const depth = { control: 6, sm: 4 };
  for (const variant of ["today", "program"]) {
    const floors = STATES.flatMap((s) => [true, false].map((p) => {
      const look = tileLook(variant, s, p);
      return (look.depth ? depth[look.depth] : 0) + look.lift;
    }));
    assert.equal(new Set(floors).size, 1, `${variant}: ${floors}`);
  }
});
