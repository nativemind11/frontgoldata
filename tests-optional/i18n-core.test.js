// Pure Node (no jsdom): the translation core and the health of the dictionaries.
// Completeness is enforced by default now (translation is finished); STUDIO_I18N_STRICT=0 turns it off.
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const Core = require("../js/studio-i18n-core.js");
const LANGS = ["en", "de", "fr", "el", "pt-PT"];
const dict = (l) => { const w = { STUDIO_I18N: {} }; new Function("window", fs.readFileSync(path.join(__dirname, "..", "js", "i18n", l + ".js"), "utf8"))(w); return w.STUDIO_I18N[l]; };

test("exact keys, {} / {#} patterns and re-ordered placeholders", () => {
  const t = Core.createTranslator({ "حفظ": "Save", "منتظر من {#} ساعة": "Waiting {} h" }).t;
  assert.equal(t("حفظ"), "Save");
  assert.equal(t("  حفظ  "), "  Save  ");                 // surrounding spaces kept
  assert.equal(t("منتظر من 3 ساعة"), "Waiting 3 h");
  assert.equal(t("منتظر من س ساعة"), "منتظر من س ساعة");   // {#} = digits only
  assert.equal(Core.createTranslator({ "{} إلى {}": "{2} of {1}" }).t("أ إلى ب"), "ب of أ");   // a language may reorder
  assert.equal(t("Hello"), "Hello");                       // no Arabic: untouched
  assert.equal(t("غير موجود"), "غير موجود");                // unknown: Arabic stays (fallback)
});
test("a leading emoji and several sentences", () => {
  const t = Core.createTranslator({ "تم الحفظ": "Saved", "جاري التحميل.": "Loading." }).t;
  assert.equal(t("✅ تم الحفظ"), "✅ Saved");
  assert.equal(t("تم الحفظ"), "Saved");
});
test("a missing key falls back to the second dictionary (English)", () => {
  const t = Core.createTranslator({ "أ": "A-de" }, { "أ": "A-en", "ب": "B-en" }).t;
  assert.equal(t("أ"), "A-de"); assert.equal(t("ب"), "B-en");
});
test("placeholders()", () => {
  assert.deepEqual(Core.placeholders("{} و {#}"), [1, 2]);
  assert.deepEqual(Core.placeholders("{2} of {1}"), [1, 2]);
  assert.deepEqual(Core.placeholders("no placeholders"), []);
});
for (const l of LANGS.slice(1)) {
  test(`${l}: no empty values, no unknown keys, placeholders match English`, () => {
    const en = dict("en"), d = dict(l);
    for (const k of Object.keys(d)) {
      assert.ok(k in en, `${l}: key not in en.js: ${k.slice(0, 50)}`);
      assert.ok(String(d[k]).trim(), `${l}: empty value for ${k.slice(0, 50)}`);
      assert.equal(Core.placeholders(d[k]).join(), Core.placeholders(en[k]).join(), `${l}: placeholders differ for ${k.slice(0, 50)}`);
    }
  });
  test(`${l}: complete (only with STUDIO_I18N_STRICT=1)`, { skip: process.env.STUDIO_I18N_STRICT === "0" }, () => {
    const en = dict("en"), d = dict(l);
    assert.deepEqual(Object.keys(en).filter((k) => !(k in d)).slice(0, 5), []);
  });
}
