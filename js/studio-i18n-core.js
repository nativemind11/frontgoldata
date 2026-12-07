// Studio — translation core (no DOM, no globals except the export).
//
// The page source is Arabic. A dictionary maps the Arabic text (whitespace collapsed) to the text in one
// language. "{}" in a key matches any text, "{#}" matches digits only. In a value, "{}" is filled with the
// matching parts in order and "{2}" picks the 2nd part (1-based), so a language can reorder them.
//
// Used by js/studio-i18n.js in the browser and by tools/*.js and tests in Node.
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.StudioI18nCore = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var ARABIC = /[\u0600-\u06FF]/;

  function norm(s) { return s.replace(/\s+/g, " ").trim(); }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  // Builds the lookup tables of one dictionary.
  function index(dict) {
    var exact = Object.create(null), patterns = [];
    Object.keys(dict || {}).forEach(function (k) {
      if (!/\{#?\}/.test(k)) { exact[k] = dict[k]; return; }
      var re = new RegExp("^" + k.split(/(\{#?\})/).map(function (part) {
        return part === "{}" ? "(.*?)" : part === "{#}" ? "(\\d+)" : escRe(part);
      }).join("") + "$");
      patterns.push({ re: re, out: dict[k], spec: k.replace(/\{#?\}/g, "").length });
    });
    patterns.sort(function (a, b) { return b.spec - a.spec; });   // most fixed text first
    return { exact: exact, patterns: patterns };
  }

  // dict = the target language; fallback = optional second dictionary (English) used for keys the target lacks.
  function createTranslator(dict, fallback) {
    var idxs = [index(dict)];
    if (fallback && fallback !== dict) idxs.push(index(fallback));

    function lookup(core, depth) {
      for (var n = 0; n < idxs.length; n++) {
        var ix = idxs[n];
        if (Object.prototype.hasOwnProperty.call(ix.exact, core)) return ix.exact[core];
        for (var i = 0; i < ix.patterns.length; i++) {
          var m = ix.patterns[i].re.exec(core);
          if (!m) continue;
          var seq = 0;
          return ix.patterns[i].out.replace(/\{(\d*)\}/g, function (_, num) {
            var g = m[num ? +num : ++seq];
            if (g === undefined) return "";
            return depth < 4 ? tr(g, depth + 1) : g;
          });
        }
      }
      return null;
    }

    // Same as lookup(), but also accepts a leading emoji / symbol / punctuation prefix.
    function lookupP(core, depth) {
      var out = lookup(core, depth);
      if (out !== null) return out;
      var m = /^([^\u0600-\u06FFA-Za-z0-9]+)([\s\S]+)$/.exec(core);
      if (m && ARABIC.test(m[2])) {
        out = lookup(m[2], depth);
        if (out !== null) return m[1] + out;
      }
      return null;
    }

    // Translate a string. Text with no Arabic, or with no dictionary match, is returned unchanged.
    function tr(s, depth) {
      depth = depth || 0;
      if (typeof s !== "string" || !ARABIC.test(s)) return s;
      var m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
      var core = norm(m[2]);
      var out = lookupP(core, depth);
      if (out === null) {
        // Several sentences joined together: translate the longest known runs of sentences.
        var parts = core.match(/[^.!؟?]+[.!؟?]+\s*|[^.!؟?]+$/g);
        if (parts && parts.length > 1) {
          var res = [], changed = false, i = 0;
          while (i < parts.length) {
            var hit = false;
            for (var j = parts.length; j > i; j--) {
              var t = lookupP(norm(parts.slice(i, j).join(" ")), depth);
              if (t !== null) { res.push(t); changed = true; i = j; hit = true; break; }
            }
            if (!hit) { res.push(parts[i].trim()); i++; }
          }
          if (changed) out = res.join(" ");
        }
      }
      return out === null ? s : m[1] + out + m[3];
    }

    return { t: tr, lookup: function (core) { return lookupP(norm(core), 0); } };
  }

  // Placeholders of a key or a value, as a sorted list of 1-based part numbers.
  // In a key every "{}" / "{#}" is the next part. In a value "{n}" names the part and "{}" is the next one.
  function placeholders(text) {
    var seq = 0, out = [];
    String(text).replace(/\{#?(\d*)\}/g, function (_, n) { out.push(n ? +n : ++seq); return ""; });
    return out.sort(function (a, b) { return a - b; });
  }

  return { ARABIC: ARABIC, norm: norm, createTranslator: createTranslator, placeholders: placeholders };
});
