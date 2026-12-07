// Studio — language engine: Arabic (source), English, German, French, Greek, European Portuguese.
//
// How it works: every page is written in Arabic. When the saved language is not "ar", this script
// translates any Arabic text it finds (page text, placeholders, tooltips, alert/confirm messages, and
// anything the page's JavaScript or the server adds later) using the dictionary of that language,
// loaded by js/studio-i18n-load.js from js/i18n/<lang>.js. Missing keys fall back to English.
// Switching back to Arabic restores the original text.
//
// To translate a new text: add the Arabic key to js/i18n/en.js and one line per language file
// (node tools/i18n-check.js tells you what is missing).
// Load order in <head>:  <script src="js/studio-i18n-load.js"></script>   (it adds the rest)
(function () {
  "use strict";

  var KEY = "studio_lang";
  var LANGS = window.STUDIO_LANGS || ["ar", "en", "de", "fr", "el", "pt-PT"];
  var LABEL = { ar: "AR", en: "EN", de: "DE", fr: "FR", el: "EL", "pt-PT": "PT" };
  var NAME = { ar: "العربية", en: "English", de: "Deutsch", fr: "Français", el: "Ελληνικά", "pt-PT": "Português (Portugal)" };
  var LOCALE = { ar: "ar-EG", en: "en-GB", de: "de-DE", fr: "fr-FR", el: "el-GR", "pt-PT": "pt-PT" };
  var Core = window.StudioI18nCore;
  var ARABIC = Core.ARABIC;
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  var ATTRS = ["placeholder", "title", "aria-label", "alt"];

  function valid(l) { return LANGS.indexOf(l) > -1 ? l : "ar"; }
  function getLang() {
    try { return valid(localStorage.getItem(KEY)); } catch (e) { return "ar"; }
  }
  var lang = getLang();

  var DICTS = window.STUDIO_I18N || {};
  var T = Core.createTranslator(lang === "ar" ? {} : (DICTS[lang] || DICTS.en || {}), DICTS.en);
  function tr(s) { return lang === "ar" ? s : T.t(s); }

  // Only Arabic is right-to-left. Set direction immediately (before the body paints) to avoid a layout jump.
  function setDir(l) {
    var h = document.documentElement;
    h.setAttribute("lang", l);
    h.setAttribute("dir", l === "ar" ? "rtl" : "ltr");
  }
  setDir(lang);
  // Hide the page until the first translation pass, so nobody sees a flash of Arabic.
  var hidden = false;
  if (lang !== "ar") {
    document.documentElement.style.visibility = "hidden";
    hidden = true;
    setTimeout(reveal, 1500); // safety net
  }
  function reveal() {
    if (hidden) { document.documentElement.style.visibility = ""; hidden = false; }
  }

  // ---------- DOM translation (with undo) ----------
  var textRec = new WeakMap();   // text node -> { src, out }
  var attrRec = new WeakMap();   // element -> { attr: { src, out } }

  function skipNode(n) {
    for (var p = n.parentNode; p && p.nodeType === 1; p = p.parentNode) {
      if (SKIP[p.nodeName] === 1 || (p.hasAttribute && p.hasAttribute("data-no-i18n"))) return true;
    }
    return false;
  }

  function doText(n) {
    var v = n.nodeValue, r = textRec.get(n);
    if (r && v === r.out) return;                 // our own output
    if (!ARABIC.test(v)) { if (r) textRec.delete(n); return; }
    if (skipNode(n)) return;
    var out = tr(v);
    textRec.set(n, { src: v, out: out });
    if (out !== v) n.nodeValue = out;
  }
  function undoText(n) {
    var r = textRec.get(n);
    if (r && n.nodeValue === r.out) n.nodeValue = r.src;
    textRec.delete(n);
  }

  function attrList(el) {
    var l = ATTRS.slice();
    if (el.nodeName === "INPUT" && /^(submit|button|reset)$/i.test(el.getAttribute("type") || "")) l.push("value");
    return l;
  }
  function doAttrs(el) {
    var list = attrList(el), rec = attrRec.get(el) || {};
    list.forEach(function (a) {
      if (!el.hasAttribute(a)) return;
      var v = el.getAttribute(a), r = rec[a];
      if (r && v === r.out) return;
      if (!ARABIC.test(v)) { delete rec[a]; return; }
      var out = tr(v);
      rec[a] = { src: v, out: out };
      if (out !== v) el.setAttribute(a, out);
    });
    attrRec.set(el, rec);
  }
  function undoAttrs(el) {
    var rec = attrRec.get(el);
    if (!rec) return;
    Object.keys(rec).forEach(function (a) {
      if (el.getAttribute(a) === rec[a].out) el.setAttribute(a, rec[a].src);
    });
    attrRec.delete(el);
  }

  function walk(root, fnText, fnEl) {
    if (!root) return;
    if (root.nodeType === 3) { fnText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && fnEl) fnEl(root);
    var tw = document.createTreeWalker(root, 1 | 4, null, false), n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) fnText(n); else if (fnEl) fnEl(n);
    }
  }

  // ---------- live updates ----------
  var observer = null;
  function onMutations(list) {
    if (lang === "ar") return;
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (m.type === "characterData") doText(m.target);
      else if (m.type === "attributes") doAttrs(m.target);
      else if (m.type === "childList") {
        for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j], doText, doAttrs);
      }
    }
  }
  function startObserver() {
    if (observer || !window.MutationObserver) return;
    observer = new MutationObserver(onMutations);
    observer.observe(document.documentElement, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: ATTRS.concat(["value"]),
    });
  }

  function applyAll() {
    if (lang !== "ar") walk(document.documentElement, doText, doAttrs);
    else walk(document.documentElement, undoText, undoAttrs);
  }

  // ---------- language switcher (six buttons) ----------
  function injectToggle() {
    if (window.QVShell) return;   // the app shell (workspace/js/shell.js) has the language list
    if (document.getElementById("studio-lang-toggle")) return;
    var header = document.querySelector(".studio-header");
    var box = document.createElement("div");
    box.className = "studio-lang";
    box.id = "studio-lang-toggle";
    box.setAttribute("data-no-i18n", "");
    box.setAttribute("role", "group");
    box.innerHTML = LANGS.map(function (l) {
      return '<button type="button" data-l="' + l + '" lang="' + l + '" title="' + NAME[l] + '" aria-label="' + NAME[l] + '">' + LABEL[l] + "</button>";
    }).join("");
    box.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button[data-l]");
      if (b) setLang(b.getAttribute("data-l"));
    });
    if (header) {
      var nav = header.querySelector("nav");
      if (!nav) {  // headers with no <nav>: group everything after the logo so the button sits at the end
        nav = document.createElement("nav");
        var kids = Array.prototype.slice.call(header.children, 1);
        kids.forEach(function (k) { nav.appendChild(k); });
        header.appendChild(nav);
      }
      nav.appendChild(box);
    } else {
      box.className += " studio-lang-floating";
      document.body.appendChild(box);
    }
    markActive();
  }
  function markActive() {
    var box = document.getElementById("studio-lang-toggle");
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll("button"), function (b) {
      var on = b.getAttribute("data-l") === lang;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  // Loads js/i18n/<l>.js when the language was not the one the page started in (live switching, no reload).
  function ensureDict(l, done) {
    if (l === "ar" || DICTS[l]) return done();
    var el = document.createElement("script");
    el.src = (window.STUDIO_I18N_BASE || "js/") + "i18n/" + l + ".js";
    el.onload = function () { DICTS = window.STUDIO_I18N || DICTS; done(); };
    el.onerror = function () { done(); };   // no dictionary: English fallback below
    document.head.appendChild(el);
    if (l !== "en" && !DICTS.en) {          // the fallback must be there too
      var en = document.createElement("script");
      en.src = (window.STUDIO_I18N_BASE || "js/") + "i18n/en.js";
      document.head.appendChild(en);
    }
  }

  function setLang(l) {
    l = valid(l);
    if (l === lang) return;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    // Pages that format dates/numbers when they render are simply reloaded in the new language.
    if (document.body && document.body.hasAttribute("data-i18n-reload")) { location.reload(); return; }
    ensureDict(l, function () {
      lang = l;
      window.STUDIO_LANG = l;
      T = Core.createTranslator(l === "ar" ? {} : (DICTS[l] || DICTS.en || {}), DICTS.en);
      setDir(l);
      walk(document.documentElement, undoText, undoAttrs);   // back to the Arabic source, then translate again
      if (l !== "ar") startObserver();
      applyAll();
      markActive();
      try { document.dispatchEvent(new CustomEvent("studio-lang-change", { detail: { lang: l } })); } catch (e) {}
    });
  }

  // ---------- dates, alert / confirm / prompt ----------
  // Pages ask for "ar-EG" (or the browser default); in the other languages the date follows the language.
  [ "toLocaleString", "toLocaleDateString", "toLocaleTimeString" ].forEach(function (name) {
    var orig = Date.prototype[name];
    Date.prototype[name] = function (loc, opts) {
      if (lang !== "ar" && (loc === undefined || (typeof loc === "string" && /^ar/i.test(loc)) || (Array.isArray(loc) && loc.length === 0))) loc = LOCALE[lang];
      return orig.call(this, loc, opts);
    };
  });
  [ "alert", "confirm", "prompt" ].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function (msg) {
      var args = Array.prototype.slice.call(arguments);
      if (lang !== "ar" && args.length) args[0] = tr(String(args[0]));
      return orig.apply(window, args);
    };
  });

  window.StudioI18n = {
    t: tr,
    getLang: function () { return lang; },
    setLang: setLang,
    locale: function () { return LOCALE[lang]; },
    languages: LANGS.slice(),
  };

  // ---------- start ----------
  if (lang !== "ar") startObserver();   // translate content as the page is parsed
  function ready() {
    injectToggle();
    if (lang !== "ar") startObserver();
    applyAll();
    reveal();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ready);
  else ready();
})();
