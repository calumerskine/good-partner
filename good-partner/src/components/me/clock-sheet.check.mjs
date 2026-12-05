// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/components/me/clock-sheet.check.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { parseClock, stepClock, typedClock } from "../../utils/loop/clock.ts";
import { chosenClock, clockSheetPlan } from "./clock-sheet.ts";

const settings = { morning: "09:00", evening: "20:00" };
const plan = (which, permission = "granted") => clockSheetPlan({ which, settings, permission });

test("morning avoids the evening; evening avoids the morning", () => {
  assert.equal(plan("morning").avoid, "20:00");
  assert.equal(plan("evening").avoid, "09:00");
  assert.equal(plan("morning").title, "askTitle");
  assert.equal(plan("evening").title, "eveningTitle");
});

test("the morning names its time only when notifications are allowed; the evening always says Save", () => {
  assert.equal(plan("morning", "granted").cta, "named");
  assert.equal(plan("morning", "denied").cta, "save");
  assert.equal(plan("morning", "undetermined").cta, "save");
  for (const p of ["granted", "denied", "undetermined"]) assert.equal(plan("evening", p).cta, "save");
});

test("save is skipped for the time already saved", () => {
  assert.equal(plan("morning").save("09:00"), false);
  assert.equal(plan("morning").save("07:30"), true);
  assert.equal(plan("evening").save("20:00"), false);
  assert.equal(plan("evening").save("20:30"), true);
});

test("what the sheet relies on from F2: stepping over the other time, and typing", () => {
  const avoid = plan("evening").avoid;
  assert.equal(stepClock("09:15", -15, avoid), "08:45"); // stepped onto the morning, it steps over it
  assert.equal(stepClock("08:45", 15, avoid), "09:15");
  assert.equal(typedClock("7", "20:00", avoid), "07:00");
  assert.equal(typedClock("2460", "20:00", avoid), "20:00"); // a time that does not exist keeps the held one
  assert.equal(typedClock("900", "20:00", avoid), "20:00"); // the avoided time keeps the held one
});

test("a time being typed is what Save writes, unless it is the avoided one", () => {
  assert.equal(chosenClock("20:00", null, "09:00"), "20:00");
  assert.equal(chosenClock("20:00", parseClock("2130"), "09:00"), "21:30");
  assert.equal(chosenClock("20:00", parseClock("9"), "09:00"), "20:00");
  assert.equal(chosenClock("20:00", parseClock("2460"), "09:00"), "20:00");
});
