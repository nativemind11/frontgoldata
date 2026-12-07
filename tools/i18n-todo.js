#!/usr/bin/env node
// Lists the English texts that still have no German translation (the four languages are filled together),
// one line per UNIQUE English text:   index|English text
//   node tools/i18n-todo.js [from] [to]      index = position of the key in js/i18n/en.js (never reorder that file; only append)
// Translate a batch into a file with lines   index|de|fr|el|pt-PT   and merge it with tools/i18n-merge.js.
"use strict";
const fs = require("fs"), path = require("path");
const load = (l) => { const w = { STUDIO_I18N: {} }; new Function("window", fs.readFileSync(path.join(__dirname, "..", "js", "i18n", l + ".js"), "utf8"))(w); return w.STUDIO_I18N[l]; };
const en = load("en"), de = load("de"), keys = Object.keys(en);
const from = +process.argv[2] || 0, to = +process.argv[3] || keys.length;
const seen = new Set(); let n = 0;
keys.forEach((k, i) => {
  if (seen.has(en[k])) return; seen.add(en[k]);          // identical English text is translated once and shared
  if (de[k] !== undefined) return;
  // a duplicate of an already translated text is filled automatically by the merge tool
  if (i >= from && i < to) { console.log(i + "|" + en[k].replace(/\n/g, " ")); n++; }
});
console.error(`${n} unique texts to translate in [${from}, ${to})`);
