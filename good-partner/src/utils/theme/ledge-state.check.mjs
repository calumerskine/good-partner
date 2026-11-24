import assert from "node:assert/strict";
import { test } from "node:test";
import { FamilyNames } from "./family.ts";
import { ledgeClasses, ledgeOffset } from "./ledge-state.ts";

/**
 * The two decisions `Ledge` makes that are not drawing: how far the face
 * stands off its slab, and which literal classes paint face, slab and outline.
 * Spec §4 (the piece) and §6 (selection stays raised; frame and slab turn
 * lavender, face keeps its own colour).
 */

test("a face rests at 0 and travels to its depth when pressed", () => {
  assert.equal(ledgeOffset({ pressed: false, disabled: false, depth: 6 }), 0);
  assert.equal(ledgeOffset({ pressed: true, disabled: false, depth: 6 }), 6);
  assert.equal(ledgeOffset({ pressed: true, disabled: false, depth: 4 }), 4);
  assert.equal(ledgeOffset({ pressed: true, disabled: false, depth: 10 }), 10);
});

test("a disabled face never travels", () => {
  assert.equal(ledgeOffset({ pressed: true, disabled: true, depth: 6 }), 0);
  assert.equal(ledgeOffset({ pressed: false, disabled: true, depth: 6 }), 0);
});

test("solid draws face on ledge with a ledge outline; soft draws soft on soft-ledge", () => {
  const solid = ledgeClasses({ family: "action", tone: "solid", selected: false });
  assert.equal(solid.face, "bg-action-face dark:bg-action-face-dark");
  assert.equal(solid.slab, "bg-action-ledge dark:bg-action-ledge-dark");
  assert.equal(solid.outline, "border-action-ledge dark:border-action-ledge-dark");

  const soft = ledgeClasses({ family: "presence", tone: "soft", selected: false });
  assert.equal(soft.face, "bg-presence-soft dark:bg-presence-soft-dark");
  assert.equal(soft.slab, "bg-presence-soft-ledge dark:bg-presence-soft-ledge-dark");
  assert.equal(
    soft.outline,
    "border-presence-soft-ledge dark:border-presence-soft-ledge-dark",
  );
});

test("selection keeps the face neutral and turns the outline and slab lavender", () => {
  const s = ledgeClasses({ family: "neutral", tone: "soft", selected: true });
  assert.match(s.face, /bg-neutral-soft /);
  assert.match(s.outline, /border-action-face/);
  assert.match(s.slab, /bg-action-face/);
});

test("selection keeps any family's face, solid or soft", () => {
  for (const family of FamilyNames) {
    for (const tone of ["solid", "soft"]) {
      const rest = ledgeClasses({ family, tone, selected: false });
      const sel = ledgeClasses({ family, tone, selected: true });
      assert.equal(sel.face, rest.face, `${family}/${tone}`);
      assert.equal(sel.outline, "border-action-face dark:border-action-face-dark");
      assert.equal(sel.slab, "bg-action-face dark:bg-action-face-dark");
    }
  }
});

test("the outline is always the slab's colour, so the two read as one piece", () => {
  for (const family of FamilyNames) {
    for (const tone of ["solid", "soft"]) {
      for (const selected of [false, true]) {
        const s = ledgeClasses({ family, tone, selected });
        assert.equal(
          s.outline.replace(/border-/g, ""),
          s.slab.replace(/bg-/g, ""),
          `${family}/${tone}/${selected}`,
        );
      }
    }
  }
});

test("every class carries its dark pair", () => {
  for (const family of FamilyNames) {
    for (const tone of ["solid", "soft"]) {
      for (const selected of [false, true]) {
        const s = ledgeClasses({ family, tone, selected });
        for (const [part, value] of Object.entries(s)) {
          const where = `${family}/${tone}/${selected}.${part}: ${value}`;
          assert.match(value, /^\S+ dark:\S+-dark$/, where);
          const [light, dark] = value.split(" ");
          assert.equal(`dark:${light}-dark`, dark, where);
        }
      }
    }
  }
});
