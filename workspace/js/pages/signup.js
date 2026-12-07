/* signup.html — contributors create their own account (PROMPT 11.2). Leaders and QA come only by invitation.
   The form never sends a role: the database trigger makes every self-made account a contributor.
   ?team=CODE pre-fills a leader's team code (the leader shares this link). Email confirmation is required. */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc, q = new URLSearchParams(location.search);
  if (await QV.session()) { QV.go("index.html"); return; }
  var team = String(q.get("team") || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
  var studio = (QV.C.studioPath || "../studio/");

  QVU.authPage(
    '<p class="eyebrow">' + esc(t("signup.eyebrow")) + "</p><h1>" + esc(t("signup.h")) + '</h1><p class="muted">' + esc(t("signup.lead")) + "</p>" +
    '<div id="m" class="msg"></div>' +
    '<form id="f" novalidate>' +
    QVU.field("name", t("f.name"), { ac: "name", ltr: true, max: 60, required: true, hint: t("f.nameLatinHint") }) +
    QVU.field("email", t("f.email"), { type: "email", ac: "email", ltr: true, max: 254, required: true }) +
    QVU.field("pw", t("f.password"), { type: "password", ac: "new-password", max: 72, required: true, hint: t("f.passwordHint") }) +
    '<div class="row">' +
    QVU.field("gender", t("f.gender"), { required: true, options: [["", t("f.choose")], ["male", t("gender.male")], ["female", t("gender.female")]] }) +
    QVU.field("age", t("f.age"), { type: "number", min: 5, maxv: 80, required: true, ltr: true }) +
    "</div>" +
    QVU.field("wa", t("f.whatsapp"), { type: "tel", ac: "tel", ltr: true, max: 40, optional: true, hint: t("f.whatsappHint") }) +
    QVU.field("team", t("f.teamCode"), { ltr: true, max: 12, optional: true, value: team, hint: t("f.teamCodeHint") }) +
    '<label class="check"><input type="checkbox" id="terms"> <span>' + t("signup.terms", {
      terms: '<a href="' + esc(studio) + 'terms.html" target="_blank" rel="noopener">' + esc(t("signup.termsLink")) + "</a>",
      privacy: '<a href="' + esc(studio) + 'privacy.html" target="_blank" rel="noopener">' + esc(t("signup.privacyLink")) + "</a>",
    }) + "</span></label>" +
    '<button class="btn btn-primary btn-block" type="submit">' + esc(t("signup.btn")) + "</button></form>" +
    '<div class="auth-links"><span>' + esc(t("signup.haveAccount")) + ' <a href="signin.html">' + esc(t("signup.toSignin")) + "</a></span>" +
    '<span class="faint">' + esc(t("signup.invitedNote")) + "</span></div>"
  );
  if (!QV.configured()) QVU.msg("#m", t("err.config"), "bad");

  QVU.$("#f").addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = QVU.$("#f button");
    var name = QVU.val("name"), email = QVU.val("email").toLowerCase(), pw = QVU.$("#pw").value;
    var gender = QVU.val("gender"), age = Number(QVU.val("age")), wa = QVU.val("wa"), code = QVU.val("team").toUpperCase();
    if (!QV.latinName(name)) return QVU.msg("#m", t("err.nameLatin"), "bad");
    if (!QV.EMAIL_RE.test(email)) return QVU.msg("#m", t("err.email"), "bad");
    if (pw.length < 8 || pw.length > 72) return QVU.msg("#m", t("err.weak"), "bad");
    if (gender !== "male" && gender !== "female") return QVU.msg("#m", t("err.gender"), "bad");
    if (!Number.isInteger(age) || age < 5 || age > 80) return QVU.msg("#m", t("err.age"), "bad");
    if (wa && !/^\+?[0-9 ()-]{6,40}$/.test(wa)) return QVU.msg("#m", t("err.whatsapp"), "bad");
    if (!QVU.$("#terms").checked) return QVU.msg("#m", t("err.terms"), "bad");
    QVU.busy(btn, true);
    if (code) {
      var c = await QV.rpcPublic("team_code_valid", { code: code });
      if (!c.ok) { QVU.busy(btn, false); return QVU.msg("#m", t(c.offline ? "err.offline" : "err.generic"), "bad"); }
      if (c.data !== true) { QVU.busy(btn, false); return QVU.msg("#m", t("err.teamCode"), "bad"); }
    }
    var r = await QV.signUp(email, pw, { name: name, locale: QVI.lang, gender: gender, age: String(age), whatsapp: wa, team_code: code });
    QVU.busy(btn, false);
    if (!r.ok) return QVU.msg("#m", t(r.err), "bad");
    if (r.signedIn) { QV.go("index.html"); return; }
    // Same answer whether or not the email already had an account (Supabase hides it too): no account probing.
    QVU.$("#f").hidden = true;
    QVU.msg("#m", t("signup.checkEmail", { email: email }), "ok");
  });
});
