#!/usr/bin/env node
// Reports Arabic texts in the pages, the front JS and the API that the English dictionary does not cover.
// Usage:  node tools/i18n-scan.js [--json]      (run from the front repo; the API repo is read from ../api if present)
"use strict";
const fs = require("fs"), path = require("path");
const Core = require("../js/studio-i18n-core.js");

const ROOT = path.join(__dirname, "..");
const API = process.env.STUDIO_API_DIR || path.join(ROOT, "..", "api");

function loadDict(lang) {
  const file = path.join(ROOT, "js", "i18n", lang + ".js");
  const sandbox = { window: { STUDIO_I18N: {} } };
  new Function("window", fs.readFileSync(file, "utf8"))(sandbox.window);
  return sandbox.window.STUDIO_I18N[lang];
}

const en = loadDict("en");
const T = Core.createTranslator(en);
const keys = Object.keys(en).map(Core.norm);

function walk(dir, exts, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.name === "node_modules" || f.name.startsWith(".") || f.name === "tests" || f.name === "tests-optional" || f.name === "tools") continue;
    const p = path.join(dir, f.name);
    if (f.isDirectory()) walk(p, exts, out); else if (exts.includes(path.extname(f.name))) out.push(p);
  }
  return out;
}

const AR = Core.ARABIC;
function stripComments(js) {
  return js.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:"'`\\])\/\/[^\n]*/g, "$1");
}
// Arabic string literals in JS source ('', "", ``). Inside a template, each ${...} is scanned on its own
// and replaced by {} so the rest matches pattern keys. A literal that holds HTML is split into its text
// pieces and its attribute values, because the browser translates those one by one after insertion.
function braceEnd(str, i) { // i = index just after "${"; returns index of the matching "}"
  let depth = 1;
  for (; i < str.length; i++) {
    const c = str[i];
    if (c === "'" || c === '"' || c === "`") { // skip nested literal
      const q = c; i++;
      for (; i < str.length && str[i] !== q; i++) { if (str[i] === "\\") i++; else if (q === "`" && str[i] === "$" && str[i + 1] === "{") { i = braceEnd(str, i + 2); } }
    } else if (c === "{") depth++;
    else if (c === "}" && --depth === 0) return i;
  }
  return str.length;
}
function pieces(s) { // text of an HTML-ish string
  const out = [];
  if (!/<[a-zA-Z\/]/.test(s)) { out.push(s); return out; }
  s.replace(/<[^>]*>/g, (tag) => {
    tag.replace(/\b(?:placeholder|title|aria-label|alt|value)\s*=\s*(?:\\?"([^"\\]*)\\?"|'([^']*)')/g, (_, a, b) => { const v = a !== undefined ? a : b; if (AR.test(v)) out.push(v); return ""; });
    return "";
  });
  s.split(/<[^>]*>/).forEach((t) => { if (AR.test(t)) out.push(t); });
  return out;
}
function jsStrings(src) {
  const out = []; const code = stripComments(src);
  let i = 0;
  while (i < code.length) {
    const c = code[i];
    if (c !== "'" && c !== '"' && c !== "`") { i++; continue; }
    const q = c; let j = i + 1, text = "";
    for (; j < code.length && code[j] !== q; j++) {
      if (code[j] === "\\") { text += code[j] + (code[j + 1] || ""); j++; continue; }
      if (q === "`" && code[j] === "$" && code[j + 1] === "{") {
        const end = braceEnd(code, j + 2);
        out.push(...jsStrings(code.slice(j + 2, end)));
        text += "{}"; j = end; continue;
      }
      if (q !== "`" && code[j] === "\n") break;
      text += code[j];
    }
    i = j + 1;
    if (AR.test(text)) {
      const clean = text.replace(/\\n/g, " ").replace(/\\(['"`\\])/g, "$1").replace(/\\u[dD][0-9a-fA-F]{3}/g, "");
      out.push(...pieces(clean));
    }
  }
  return out;
}
function htmlStrings(html) {
  const out = [];
  html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gi, (_, js) => { out.push(...jsStrings(js)); return ""; });
  const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, "").replace(/<style\b[\s\S]*?<\/style>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  out.push(...pieces(body));
  return out;
}

function covered(s) {
  const n = Core.norm(s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'"));
  if (!AR.test(n)) return "skip";
  if (!/[\u0621-\u064A]/.test(n)) return "skip";                 // only Arabic-Indic digits / punctuation
  if (/[\[\]\\|]{2,}|\\s|\(\?:/.test(n)) return "skip";       // regular expressions
  // a "{}" in the candidate stands for run-time text; also try it as a number so "{#}" keys match
  for (const filler of ["1", "x"]) {
    const probe = n.replace(/\{\}/g, filler), tp = T.t(probe);
    if (tp !== probe && !AR.test(tp)) return "yes";
  }
  const t = T.t(n);
  if (t !== n && !AR.test(t.replace(/[^\u0600-\u06FF]/g, "") ) ) return "yes";
  if (t !== n) return AR.test(t) ? "partial" : "yes";
  // fragment of a longer key (strings that the page glues together at run time)
  if (keys.some((k) => k.includes(n))) return "fragment";
  return "no";
}

const missing = new Map(), partial = new Map(), fragments = new Map();
function add(map, s, file) { const k = Core.norm(s); if (!map.has(k)) map.set(k, new Set()); map.get(k).add(path.relative(path.join(ROOT, ".."), file)); }

const targets = [];
for (const f of walk(ROOT, [".html"])) targets.push([f, "html"]);
for (const f of walk(path.join(ROOT, "js"), [".js"])) if (!/js[\\/](i18n[\\/]|studio-i18n)/.test(path.relative(ROOT, f) ) && !/wav-engine|wav-recorder|waveform/.test(f)) targets.push([f, "js"]);
const NOT_UI = /emailTemplates\.js$/;   // e-mails move to Resend in Phase 7
if (process.env.SKIP_API !== "1") for (const f of walk(API, [".js"])) if (!NOT_UI.test(f)) targets.push([f, "js"]);

for (const [f, kind] of targets) {
  const src = fs.readFileSync(f, "utf8");
  for (const s of kind === "html" ? htmlStrings(src) : jsStrings(src)) {
    const c = covered(s);
    if (c === "no") add(missing, s, f); else if (c === "partial") add(partial, s, f); else if (c === "fragment") add(fragments, s, f);
  }
}

if (process.argv.includes("--json")) {
  console.log(JSON.stringify({ missing: [...missing].map(([k, v]) => ({ text: k, files: [...v] })), partial: [...partial].map(([k]) => k), fragments: [...fragments].map(([k]) => k) }, null, 1));
} else {
  console.log(`dictionary keys: ${keys.length}`);
  console.log(`MISSING: ${missing.size}   PARTIAL: ${partial.size}   FRAGMENTS (part of a longer key): ${fragments.size}`);
  for (const [k, v] of missing) console.log("MISSING |", k, "|", [...v].join(", "));
  for (const [k, v] of partial) console.log("PARTIAL |", k, "|", [...v].join(", "));
}
process.exitCode = missing.size ? 1 : 0;
