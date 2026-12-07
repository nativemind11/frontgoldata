/* Questverse Workspace — languages. Dictionaries live in js/i18n/<lang>.js as QV_I18N[<lang>] = { key: "text" }.
   ar and en are complete; de, fr, el, pt-PT are offered in the switcher and fall back to English key by key
   until Phase 8. Placeholders: {name}. The choice is saved in localStorage "qv.lang" (same origin as the Studio),
   and mirrored to "studio_lang" so the Studio opens in the same language. Runs in <head> to set lang/dir early. */
(function () {
  "use strict";
  var LANGS = [
    { code: "ar", label: "العربية", dir: "rtl", intl: "ar-EG" },
    { code: "en", label: "English", dir: "ltr", intl: "en-GB" },
    { code: "de", label: "Deutsch", dir: "ltr", intl: "de-DE" },
    { code: "fr", label: "Français", dir: "ltr", intl: "fr-FR" },
    { code: "el", label: "Ελληνικά", dir: "ltr", intl: "el-GR" },
    { code: "pt-PT", label: "Português (PT)", dir: "ltr", intl: "pt-PT" },
  ];
  var CODES = LANGS.map(function (l) { return l.code; });
  window.QV_I18N = window.QV_I18N || {};

  function pick() {
    var v = null;
    try { v = localStorage.getItem("qv.lang"); } catch (e) {}
    if (CODES.indexOf(v) > -1) return v;
    var nav = String((navigator.languages && navigator.languages[0]) || navigator.language || "en");
    if (/^pt/i.test(nav)) return "pt-PT";
    var short = nav.slice(0, 2).toLowerCase();
    return CODES.indexOf(short) > -1 ? short : "en";
  }
  var lang = pick();
  var info = LANGS[CODES.indexOf(lang)];
  document.documentElement.lang = lang;
  document.documentElement.dir = info.dir;

  function t(key, vars) {
    var D = window.QV_I18N;
    var s = (D[lang] && D[lang][key]) || (D.en && D.en[key]);
    if (s == null) s = key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; });
    return s;
  }
  function has(key) { var D = window.QV_I18N; return !!((D[lang] && D[lang][key]) || (D.en && D.en[key])); }
  function set(code, reload) {
    if (CODES.indexOf(code) < 0) return;
    try { localStorage.setItem("qv.lang", code); localStorage.setItem("studio_lang", code); } catch (e) {}
    if (reload !== false) location.reload();
  }
  function date(v, withTime) {
    if (!v) return "";
    var d = new Date(v);
    if (isNaN(d)) return "";
    var o = withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" };
    try { return new Intl.DateTimeFormat(info.intl, o).format(d); } catch (e) { return d.toISOString().slice(0, 10); }
  }
  function num(n) { try { return new Intl.NumberFormat(info.intl).format(n); } catch (e) { return String(n); } }

  window.QVI = { LANGS: LANGS, CODES: CODES, lang: lang, dir: info.dir, t: t, has: has, set: set, date: date, num: num };
})();
