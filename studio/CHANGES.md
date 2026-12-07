# CHANGES — questverse-frontend

## Split (2026-12-07) — site and Studio separated

- The repo root is the ORIGINAL public site, byte for byte (checked with `diff -r` against `frontgoldata-updated__2_.zip`: the only difference is the new `studio/` folder).
- Everything of the Studio now lives in `studio/` (pages, `css/studio.css`, `js/studio-*.js`, `js/wav-*.js`, `js/waveform.js`, `js/i18n/{en,de,fr,el,pt-PT}.js`, `js/config.js`, `tools/`, `tests-optional/`, `assets/`, `package.json`). Public address: `<site>/studio/`.
- Phase 1/2 had overwritten site files (`index.html`, `js/config.js`, `robots.txt`, `js/i18n/en.js`, `de.js`, `fr.js`). The site versions are back; the Studio versions moved to `studio/`.
- `studio/404.html` used absolute paths (`/js/...`); now relative. (GitHub Pages only uses the root 404, so this file is only reachable directly.)
- Not copied: the Studio `robots.txt` (crawlers read only the root one) and `.github/workflows/pages.yml` (the site keeps its original branch-based Pages deploy, which serves `studio/` too). Studio pages keep `noindex,nofollow`. Site `robots.txt`, `sitemap.xml` and nav have NO link to the Studio.
- RUN: `node tools/i18n-check.js` 100% x4; `node --test tests-optional/i18n-core.test.js` 12/12; recording engine files byte-identical to Phase 2.
- NOT RUN: browser check of the Studio pages under `/studio/`; the 6 optional UI tests flagged in Phase 2.

## Phase 2 (PARTIAL, delivery 4) — translation 100% (2026-12-07)

**Status: translation finished; tests and native review still open.**

- `js/i18n/de.js`, `fr.js`, `el.js`, `pt-PT.js`: the last 203 unique texts (index 1355 on: real names, scripts by gender/age, codes by age group, task price, deadline, QA boxes, privacy, terms, validation messages) translated. Now 1569/1569 keys in each language, no empty value, placeholders match.
- RUN: `node tools/i18n-check.js` = 100% for all four; `STUDIO_I18N_STRICT=1 node --test tests-optional/i18n-core.test.js` = 12 of 12 pass; `node tools/i18n-scan.js`: only the Drive result page of the API is not covered.
- No page, script or CSS changed. `DELETED.txt` empty.
- NOT DONE: jsdom test that opens every page in every language; the 6 failing optional UI tests (not investigated); opening the pages in a real browser (360 px switcher, `recording.html` live switch); native review of the four languages (`REVIEW.md`).

## Phase 2 (PARTIAL, delivery 3) — translation 87% of the keys (2026-12-07)

**Status: NOT finished.** Only the translation moved forward in this delivery.

### What changed
- `js/i18n/de.js`, `fr.js`, `el.js`, `pt-PT.js`: 385 more unique English texts translated (indexes 949 to 1354). Now 1253 of 1456 unique texts (1366 of 1569 keys, 87%) in each of the four languages. Word choices of `REVIEW.md` kept.
- No page, engine, tool or test file changed. No file deleted (`DELETED.txt` empty).

### RUN
- `node tools/i18n-check.js`: de / fr / el / pt-PT each 1366 of 1569, no empty value, no placeholder mismatch.
- `node --test tests-optional/i18n-core.test.js`: 12 tests, 8 pass, 4 skipped (strict completeness, would fail until the translation ends).
- jsdom could be installed this time, so the optional UI tests ran for the first time (NOT investigated, NOT fixed): task-card-ui 1 pass (skips its body without STUDIO_FRONT); ui-drive 5 pass 1 fail; ui-login-back 3 pass 1 fail; ui-password printed no result; ui-publish 3 pass; ui-qa-boxes 1 pass; ui-talent 9 pass 2 fail; ui-v9 10 pass 1 fail. Whether these failures come from Phase 1/2 or from the original code is NOT checked yet.

### Not done yet (Phase 2 continues)
1. 203 unique English texts (index 1355 on) into the four languages: `node tools/i18n-todo.js 0 2000`.
2. API error codes (329 Arabic literals), the jsdom page-by-language test, the strict test on, the failing UI tests above.
3. Native review (`REVIEW.md`).

## Phase 2 (PARTIAL, delivery 2) — six languages: engine done, translation 62% of the keys done (2026-12)

**Status: NOT finished. Do not call Phase 2 done.** The engine, the loader, the English dictionary, the page changes and the tools are complete; the German / French / Greek / Portuguese texts are translated for 868 of 1456 unique English texts (975 of 1569 keys, 62%); delivery 1 had 394 (27%). Missing keys show in ENGLISH (never in Arabic), so the site works in all six languages today, with the untranslated part in English.

### What changed
- **New engine, six languages (ar, en, de, fr, el, pt-PT).** `js/studio-i18n-core.js` (pure lookup logic, also used by Node tools and tests), `js/studio-i18n.js` (DOM, switcher, dates, alert/confirm), `js/studio-i18n-load.js` (reads the saved language and loads ONLY that language's dictionary, so Arabic loads none and German loads English + German). Every page now has one `<script src="js/studio-i18n-load.js">` instead of the two old script tags. The loader works from any page depth.
- **Dictionaries split per language** in `js/i18n/`: `en.js` (1569 keys, the source of the keys, never reorder it, only append), `de.js`, `fr.js`, `el.js`, `pt-PT.js` (same keys). `js/studio-i18n-dict.js` is deleted (see `DELETED.txt`). A key missing in a language falls back to English.
- **Switcher with six buttons** (AR EN DE FR EL PT), RTL only for Arabic (`dir` follows the language), live switching without reload except on the pages that already reloaded (`data-i18n-reload`), which format dates when they render. A language chosen on one page is kept on all pages (same `studio_lang` key; old values `ar` / `en` still work).
- **Dates:** pages that ask for `ar-EG` (or the browser default) get `en-GB`, `de-DE`, `fr-FR`, `el-GR` or `pt-PT` in the other languages. `acceptance.html` and `feedback.html` take their locale from the engine and no longer use an Arabic comma in LTR languages.
- **`privacy.html`, `terms.html`, `404.html`** were static English + Arabic pages with no engine. They are now Arabic-source pages (the English section was removed and its authored text became the English dictionary values) and use the engine, theme and switcher like every other page.
- **94 new keys**: texts the old dictionary did not cover were found by the new scanner and added (confirm dialogs of `edit-task.html`, privacy/terms, price table, share texts, API messages such as quota and task-password errors, composed labels such as "boys" / "girls").
- **Tools:** `tools/i18n-scan.js` (walks the pages, the shared JS and the API and reports Arabic texts the English dictionary does not cover), `tools/i18n-check.js` (per-language coverage, empty values, placeholder mismatches; `--strict` fails when incomplete), `tools/i18n-todo.js` and `tools/i18n-merge.js` (the way to finish the translation: list the untranslated English texts, translate a batch, merge it with validation).
- **Tests:** new `tests-optional/i18n-core.test.js` (pure Node). `tests-optional/ui-helper.js` and `ui-password.test.js` were updated for the new script layout (the helper inlines what the loader would load, because jsdom does not fetch `document.write` scripts).

### RUN
- `node --test tests-optional/i18n-core.test.js`: 12 tests, 8 pass, 4 skipped (the completeness tests, which only run with `STUDIO_I18N_STRICT=1` and WOULD FAIL now).
- `node tools/i18n-scan.js`: 0 real gaps. It still lists 9 lines that are not page text: two code fragments, the SQL of a cleanup query (its stored message IS in the dictionary), the password-reset e-mail subject, and the Drive result page of the API (those pages are made on the server, see "Not done").
- `node tools/i18n-check.js`: de / fr / el / pt-PT each 975 of 1569 (delivery 2; 493 in delivery 1), no empty value, no placeholder mismatch.
- API suite after the rebuild: 168 tests, 75 pass, 12 files fail (module not found), 81 skipped, exactly as in Phase 1. The API was not changed in this delivery.

### NOT RUN
- The jsdom page-by-page run (every page in every language, no Arabic left in an LTR page) is NOT written and NOT run: `jsdom` is not installable here. Every existing UI test in `tests-optional/` is NOT RUN for the same reason, including the ones I touched.
- Nothing was opened in a real browser: the six-button switcher on a 360 px phone, the first-paint hiding, live switching on `recording.html`, and the `document.write` loader are unverified.

### Not done yet (Phase 2 continues in the next chat)
1. Translate the remaining 588 unique English texts (594 keys) into de / fr / el / pt-PT (`node tools/i18n-todo.js 460` lists them, `tools/i18n-merge.js` merges them).
2. API: add a machine code to every error that still returns only an Arabic sentence (329 Arabic literals in the API). Planned default: a small response wrapper adds a deterministic `code` (existing codes are kept); the front keeps translating by the Arabic text, so the Arabic stays the fallback.
3. The jsdom test of every page in every language.
4. Server-made pages still Arabic: the Google Drive result page (`routes/studio/drive.js`, already Arabic + English) and the reset e-mail (moves to Resend in Phase 7).
5. `REVIEW.md` is written; a native speaker must still check the four new languages.

### Default I chose
- German "Sie", French "vous", Greek formal plural, European Portuguese ("utilizador", "palavra-passe", "ficheiro", "guião", "colaborador"). The words for the roles are in `REVIEW.md`.
- A missing translation falls back to English, not Arabic.
- Messages that mention old migration files (for example "run migration_studio_v7.sql") were translated as they are; they are obsolete since Phase 1 folded the migrations into `db/schema_studio.sql`, and should be reworded when the API is touched.

## Phase 1 — Questverse Studio as a straight rebranded copy (2026-12)

Base: the Gigverse Studio frontend, copied in full and rebranded. Layout and behaviour are unchanged.

### What changed
- **Identity from the public Questverse site:** `css/studio.css` tokens (ink / mist / blue `#3d7bff` / `#2a5fe0`), fonts (IBM Plex Sans Arabic, Instrument Sans, Noto Kufi Arabic for titles, Syne, JetBrains Mono), light and dark themes re-coloured, logo mark in every header (the Questverse mark from the public site's `favicon.svg`), favicons and touch icon replaced.
- **Names:** no old brand name, domain or email is left in the code (privacy and terms pages say Questverse Studio; their contact line is a placeholder `contact@YOUR-DOMAIN.example` that the owner must replace).
- **Private:** `noindex,nofollow` meta on all 21 pages, new `robots.txt` (`Disallow: /`), `CNAME` removed, domain-bound `og:url` / `og:image` / `twitter:image` tags and `og-image.png` / `favicon.ico` removed.
- `js/config.js`: `apiBase` is now the placeholder `https://YOUR-STUDIO-API.vercel.app` (set it after deploying the API).
- `README.md`, `package.json`, GitHub Pages workflow comment updated.

### Recording engine
`js/wav-engine.js` and `js/wav-recorder.js` are byte-identical to the source. `js/waveform.js` differs in ONE comment (`// Nativoya purple` is now `// legacy default colour`). Every `<script>` block and the inline `<style>` of `recording.html` are identical (checked by script); only its head tags and header logo changed.

### Tests
NOT RUN: the optional UI tests in `tests-optional/` need `jsdom`, which could not be installed here (no package registry). Only the test helper's fake page address was changed.
RUN: a script confirmed all 18 pages with a header carry the new logo, all 21 pages carry `noindex`, and no page still references the removed icon or og files.

### Default I chose / not changed
- The waveform colours inside `recording.html`'s script (`#7BB4F2` / `#007AFF`) are left exactly as they are, because that file's script is part of the protected recording engine. They are close to the new blue. Say so if you want a colour-only change there.
- Page titles keep "— Studio" (they are dictionary keys; Phase 2). Storage keys unchanged (see the API's CHANGES.md).
- Fonts load from Google Fonts like before. Not checked on a real device or in a real browser here.
