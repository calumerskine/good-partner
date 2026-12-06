// node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test src/utils/loop/purity.check.mjs
// The ground rules of utils/loop, read off the source text (03-rules §3, §4.1, §5.2): pure modules Node can load,
// no clock, no zone outside toWall and fromWall, erasable syntax, a check beside every module.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const dir = new URL("./", import.meta.url);
const modules = readdirSync(dir).filter((f) => f.endsWith(".ts")).sort();
const source = Object.fromEntries(modules.map((f) => [f, readFileSync(new URL(f, dir), "utf8")]));

/** Every import (and re-export) statement of a file: whether it is type-only, and its specifier. */
const importsOf = (text) =>
  [...text.matchAll(/^(?:import|export)\s+(type\s+)?(?:[^'"();=]*?\sfrom\s+)?['"]([^'"]+)['"]/gm)].map((m) => ({ type: !!m[1], spec: m[2], text: m[0] }));

test("the rules are there to check", () => {
  for (const f of ["types.ts", "time.ts"]) assert.ok(modules.includes(f), f);
});

test("rules import @/ only as types", () => {
  for (const [file, text] of Object.entries(source))
    for (const line of text.split("\n"))
      if (line.includes("from '@/") || line.includes('from "@/')) assert.ok(line.startsWith("import type "), `${file}: ${line}`);
});

test("rules import nothing outside utils/loop but the domain types", () => {
  for (const [file, text] of Object.entries(source))
    for (const imp of importsOf(text)) {
      if (imp.type && imp.spec.startsWith("@/")) assert.equal(imp.spec, "@/types/domain", `${file}: ${imp.text}`);
      else assert.ok(imp.spec.startsWith("./") && imp.spec.endsWith(".ts"), `${file}: ${imp.text}`);
    }
});

test("no React, no clock, no random", () => {
  for (const [file, text] of Object.entries(source))
    for (const banned of ["from 'react", 'from "react', "Date.now(", "new Date()", "Math.random(", "performance.now("])
      assert.ok(!text.includes(banned), `${file} contains ${banned}`);
});

test("only toWall and fromWall know the zone", () => {
  const local = /\.get(FullYear|Month|Date|Day|Hours|Minutes|Seconds|Milliseconds)\(/;
  const constructed = /new Date\([^)]*,/;
  let exempt = 0;
  for (const [file, text] of Object.entries(source))
    for (const block of text.split("\nexport ")) {
      if (file === "time.ts" && (block.startsWith("function toWall(") || block.startsWith("function fromWall("))) {
        exempt++;
        continue;
      }
      for (const bad of [local, /getTimezoneOffset/, constructed]) assert.ok(!bad.test(block), `${file}: ${bad} in\n${block.slice(0, 200)}`);
    }
  assert.equal(exempt, 2, "toWall and fromWall are found, and only they are exempt");
});

test("erasable syntax only", () => {
  for (const [file, text] of Object.entries(source)) {
    assert.ok(!/\benum\s/.test(text), `${file}: enum`);
    assert.ok(!/\bnamespace\s/.test(text), `${file}: namespace`);
  }
});

test("every module has a check", () => {
  for (const file of modules.filter((f) => f !== "types.ts")) assert.ok(existsSync(new URL(file.replace(/\.ts$/, ".check.mjs"), dir)), `${file} has no check`);
});
