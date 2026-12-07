// Studio — language loader. Load this FIRST in <head>, before js/studio-i18n.js:
//   <script src="js/studio-i18n-load.js"></script>
//
// Reads the saved language (localStorage "studio_lang") and writes the tags for the core, the dictionary of
// that language only (js/i18n/<lang>.js) and the engine. Arabic needs no dictionary. Done with
// document.write on purpose: scripts written this way run in order before the page body is parsed,
// so the first paint is already translated.
(function () {
  "use strict";
  var LANGS = ["ar", "en", "de", "fr", "el", "pt-PT"];
  var lang = "ar";
  try { var v = localStorage.getItem("studio_lang"); if (LANGS.indexOf(v) > -1) lang = v; } catch (e) {}
  window.STUDIO_LANGS = LANGS;
  window.STUDIO_LANG = lang;
  var base = (function () {   // folder this script was loaded from (works from any page depth)
    var s = document.currentScript && document.currentScript.src;
    return s ? s.slice(0, s.lastIndexOf("/") + 1) : "js/";
  })();
  window.STUDIO_I18N_BASE = base;
  var tags = '<script src="' + base + 'studio-i18n-core.js"><\/script>';
  if (lang !== "ar") {
    tags += '<script src="' + base + 'i18n/en.js"><\/script>';                       // English = fallback for any key a language lacks
    if (lang !== "en") tags += '<script src="' + base + 'i18n/' + lang + '.js"><\/script>';
  }
  tags += '<script src="' + base + 'studio-i18n.js"><\/script>';
  document.write(tags);
})();
