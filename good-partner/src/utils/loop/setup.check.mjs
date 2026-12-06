// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/setup.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { setupComplete, stepTogether, togetherMonths, typedNumber, typeTogether } from "./setup.ts";

test("setup: the steppers stop at their bounds, and Continue waits for all three", () => {
  const step = (t, f, d) => stepTogether(t, f, d, 70);
  assert.deepEqual(step({ years: 0, months: 0 }, "years", -1), { years: 0, months: 0 });
  assert.deepEqual(step({ years: 70, months: 3 }, "years", 1), { years: 70, months: 3 }); // never "120 years"
  assert.deepEqual(step({ years: 2, months: 11 }, "months", 1), { years: 2, months: 11 }); // months do not roll into years
  assert.deepEqual(step({ years: 2, months: 0 }, "months", -1), { years: 2, months: 0 });
  assert.equal(togetherMonths({ years: 6, months: 4 }), 76); // stored as months
  assert.equal(setupComplete({ living: "ldr", state: "drifting", years: 0, months: 0 }), false);
  assert.equal(setupComplete({ living: "ldr", state: null, years: 2, months: 0 }), false);
  assert.equal(setupComplete({ living: "ldr", state: "drifting", years: 0, months: 3 }), true);
});
test("typing a number into a stepper: digits, two at most, held to the bounds", () => {
  const type = (t, f, v) => typeTogether(t, f, v, 70);
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "12"), { years: 12, months: 3 });
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "99"), { years: 70, months: 3 }); // never past the limit
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "123"), { years: 12, months: 3 }); // the third digit is not taken
  assert.deepEqual(type({ years: 2, months: 3 }, "months", "40"), { years: 2, months: 11 }); // months do not roll into years
  assert.deepEqual(type({ years: 2, months: 3 }, "months", "0"), { years: 2, months: 0 });
  assert.deepEqual(type({ years: 2, months: 3 }, "years", ""), { years: 2, months: 3 }); // left empty: what it held
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "x"), { years: 2, months: 3 });
  assert.deepEqual(type({ years: 2, months: 3 }, "years", "07"), { years: 7, months: 3 });
  assert.equal(typedNumber("5", 1, 3), 3);
});
