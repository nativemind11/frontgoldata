#!/usr/bin/env node
// Merges translation batches into js/i18n/{de,fr,el,pt-PT}.js:   node tools/i18n-merge.js batch1.txt [batch2.txt ...]
// Batch line:  index|de|fr|el|pt-PT   (index from tools/i18n-todo.js; no "|" inside a text; keep every {} / {#} / {2}).
// Checks: five columns, no empty text, same placeholders as English. Texts with the same English are filled in automatically.
"use strict";
const fs = require("fs"), path = require("path");
const Core = require("../js/studio-i18n-core.js");
const LANGS = ["de", "fr", "el", "pt-PT"];
const DIR = path.join(__dirname, "..", "js", "i18n");
const load = (l) => { const w = { STUDIO_I18N: {} }; new Function("window", fs.readFileSync(path.join(DIR, l + ".js"), "utf8"))(w); return w.STUDIO_I18N[l]; };
const en = load("en"), keys = Object.keys(en);
const dicts = Object.fromEntries(LANGS.map((l) => [l, Object.assign({}, load(l))]));
const problems = [];
for (const file of process.argv.slice(2)) {
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    const p = line.split("|");
    if (p.length !== 5) { problems.push(`${file}: expected 5 columns: ${line.slice(0, 60)}`); continue; }
    const key = keys[+p[0]];
    if (key === undefined) { problems.push(`${file}: unknown index ${p[0]}`); continue; }
    LANGS.forEach((l, i) => {
      const v = p[i + 1].trim();
      if (!v) return problems.push(`${l} #${p[0]}: empty`);
      if (Core.placeholders(v).join() !== Core.placeholders(en[key]).join()) return problems.push(`${l} #${p[0]}: placeholders differ  ${v.slice(0, 50)}`);
      dicts[l][key] = v;
    });
  }
}
if (problems.length) { console.error("NOT WRITTEN, fix these first:\n  " + problems.slice(0, 40).join("\n  ")); process.exit(1); }
// same English text => same translation
const byEn = {}; keys.forEach((k) => { if (dicts.de[k] !== undefined && byEn[en[k]] === undefined) byEn[en[k]] = k; });
keys.forEach((k) => { if (dicts.de[k] === undefined && byEn[en[k]] !== undefined) LANGS.forEach((l) => { dicts[l][k] = dicts[l][byEn[en[k]]]; }); });
const NAME = { de: "German", fr: "French", el: "Greek", "pt-PT": "European Portuguese" };
for (const l of LANGS) {
  const body = keys.filter((k) => dicts[l][k] !== undefined).map((k) => "  " + JSON.stringify(k) + ": " + JSON.stringify(dicts[l][k]) + ",\n").join("");
  fs.writeFileSync(path.join(DIR, l + ".js"), `// Studio — ${NAME[l]} dictionary (MACHINE DRAFT — see REVIEW.md). Key = the Arabic text; same keys as en.js.\n(window.STUDIO_I18N = window.STUDIO_I18N || {})[${JSON.stringify(l)}] = {\n${body}};\n`);
}
console.log("merged. Now run: node tools/i18n-check.js");
