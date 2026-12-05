// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/ui/stage-tile-look.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { pulses, ringPulseFrame, tileLook } from "./stage-tile-look.ts";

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

test("on the program screen: done presses on a 4 slab, current is a flat piece, later is a flat block", () => {
  assert.deepEqual(tileLook("program", "done", true), { kind: "pressable", family: "done", tone: "solid", depth: "sm", radius: "tile", face: 56, glyph: "check", ring: false, role: "button", lift: 0, softEdge: false });
  assert.equal(tileLook("program", "done", false).kind, "static");
  assert.equal(tileLook("program", "done", false).lift, 4, "a static done tile lines up with a pressable one");
  const current = tileLook("program", "current", true);
  assert.equal(current.kind, "static"); assert.equal(current.glyph, "tileNumber");
  // The lab as built (`.ledge.static` in v2, screen review M2): the v2 `.solid > .face` shadow overrides the ring, the
  // face's 2 pt outline is the soft ledge, and with no slab and no margin it stands on the row's baseline, 4 under
  // its neighbours' faces.
  assert.equal(current.ring, false, "no ring on the program screen");
  assert.equal(current.softEdge, true, "outlined in the soft ledge");
  assert.equal(current.lift, 0, "on the row's baseline");
  const later = tileLook("program", "later", true);
  assert.equal(later.kind, "flat"); assert.equal(later.glyph, "tileNumberFlat"); assert.equal(later.family, null); assert.equal(later.lift, 4);
});

test("every face on one row sits on the same floor, but the program screen's current tile", () => {
  const depth = { control: 6, sm: 4 };
  for (const variant of ["today", "program"]) {
    const floors = STATES.filter((s) => !(variant === "program" && s === "current")).flatMap((s) => [true, false].map((p) => {
      const look = tileLook(variant, s, p);
      return (look.depth ? depth[look.depth] : 0) + look.lift;
    }));
    assert.equal(new Set(floors).size, 1, `${variant}: ${floors}`);
  }
});

test("pulses: only the tile named, only while it is current, never under Reduce Motion (today-ring-pulse)", () => {
  assert.equal(pulses({ pulse: 3, n: 3, state: "current", reduceMotion: false }), true);
  assert.equal(pulses({ pulse: 3, n: 4, state: "current", reduceMotion: false }), false);
  assert.equal(pulses({ pulse: 3, n: 3, state: "done", reduceMotion: false }), false);
  assert.equal(pulses({ pulse: 3, n: 3, state: "later", reduceMotion: false }), false);
  assert.equal(pulses({ pulse: null, n: 3, state: "current", reduceMotion: false }), false);
  assert.equal(pulses({ pulse: undefined, n: 3, state: "current", reduceMotion: false }), false);
  assert.equal(pulses({ pulse: 3, n: 3, state: "current", reduceMotion: true }), false);
});

test("ringPulseFrame: the second ring grows 1 to 1.22 and fades 0.5 to 0, hidden before it starts", () => {
  const at = (p) => ringPulseFrame(p, 1.22, 0.5);
  assert.deepEqual(at(0), { scale: 1, opacity: 0 });
  const start = at(0.0001);
  assert.ok(Math.abs(start.scale - 1) < 0.001 && Math.abs(start.opacity - 0.5) < 0.001);
  const mid = at(0.5);
  assert.ok(Math.abs(mid.scale - 1.11) < 1e-9 && Math.abs(mid.opacity - 0.25) < 1e-9);
  assert.deepEqual(at(1), { scale: 1.22, opacity: 0 });
});
