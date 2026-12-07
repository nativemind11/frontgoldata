#!/usr/bin/env node
// Dictionary health check:   node tools/i18n-check.js [--strict]
// Reports, per language, how many keys of js/i18n/en.js are translated, and finds empty values and placeholder mismatches.
// --strict: exit code 1 when any language is incomplete or broken (use it once the translation is finished).
"use strict";
const fs = require("fs"), path = require("path");
const Core = require("../js/studio-i18n-core.js");
const LANGS = ["de", "fr", "el", "pt-PT"];
function load(lang) {
  const w = { STUDIO_I18N: {} };
  new Function("window", fs.readFileSync(path.join(__dirname, "..", "js", "i18n", lang + ".js"), "utf8"))(w);
  return w.STUDIO_I18N[lang];
}
const en = load("en"), keys = Object.keys(en);
let bad = 0;
console.log(`en: ${keys.length} keys`);
for (const l of LANGS) {
  const d = load(l);
  // identical English text is translated once and shared, so count by unique English text too
  const missing = keys.filter((k) => d[k] === undefined);
  const empty = keys.filter((k) => d[k] !== undefined && !String(d[k]).trim());
  const ph = keys.filter((k) => d[k] !== undefined && Core.placeholders(en[k]).join() !== Core.placeholders(d[k]).join());
  const extra = Object.keys(d).filter((k) => en[k] === undefined);
  const pct = Math.round(((keys.length - missing.length) / keys.length) * 100);
  console.log(`${l.padEnd(6)} ${keys.length - missing.length}/${keys.length} (${pct}%)  missing ${missing.length}  empty ${empty.length}  placeholder-mismatch ${ph.length}  extra ${extra.length}`);
  ph.slice(0, 5).forEach((k) => console.log("   placeholders:", k.slice(0, 60)));
  if (missing.length || empty.length || ph.length || extra.length) bad++;
}
if (process.argv.includes("--strict") && bad) process.exit(1);
