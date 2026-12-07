/* profile.html — own details, language, email preferences, password. Writes only the columns the database grants
   (name, locale, gender, age, whatsapp, mute_optional_emails); role, status, leader and team code are not editable here. */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc;
  var me = await QV.guard();
  var c = me.role === "contributor";
  QVU.shell(me, "profile.html");
  var leaderName = "";
  if (c && me.leader_id) {
    var lr = await QV.rest("profiles?id=eq." + me.leader_id + "&select=name,email");
    var l = lr.ok && Array.isArray(lr.data) ? lr.data[0] : null;
    if (l) leaderName = l.name || l.email;
  }
  QVU.page(
    '<div class="page-head"><div><p class="eyebrow">' + esc(t("brand.sub")) + "</p><h1>" + esc(t("prof.h")) + '</h1><p class="muted"><span class="ltr">' + esc(me.email) + "</span> &nbsp;" + QVU.roleBadge(me.role) + "</p></div></div>" +
    '<div class="grid-2"><section class="card"><h2>' + esc(t("prof.details")) + '</h2><div id="m" class="msg"></div><form id="f" novalidate>' +
    QVU.field("name", t("f.name"), { ac: "name", ltr: c, max: c ? 60 : 80, required: true, value: me.name || "", hint: c ? t("f.nameLatinHint") : undefined }) +
    QVU.field("locale", t("prof.language"), { value: me.locale || QVI.lang, options: QVI.LANGS.map(function (x) { return [x.code, x.label]; }), hint: t("prof.languageHint") }) +
    (c ? '<div class="row">' +
      QVU.field("gender", t("f.gender"), { value: me.gender || "", options: [["", t("f.choose")], ["male", t("gender.male")], ["female", t("gender.female")]] }) +
      QVU.field("age", t("f.age"), { type: "number", min: 5, maxv: 80, ltr: true, value: me.age == null ? "" : me.age }) + "</div>" +
      QVU.field("wa", t("f.whatsapp"), { type: "tel", ltr: true, max: 40, optional: true, value: me.whatsapp || "" }) : "") +
    '<label class="check"><input type="checkbox" id="mute"' + (me.mute_optional_emails ? " checked" : "") + "> <span>" + esc(t("prof.mute")) + "<br><span class=\"faint\">" + esc(t("prof.muteHint")) + "</span></span></label>" +
    '<button class="btn btn-primary" type="submit">' + esc(t("common.save")) + "</button></form></section>" +
    "<div>" +
    (c ? '<section class="card"><h2>' + esc(t("home.team")) + '</h2><p class="muted">' + esc(leaderName ? t("home.yourLeader", { name: leaderName }) : t("home.noTeam")) + "</p></section>" : "") +
    (me.role === "leader" ? '<section class="card"><h2>' + esc(t("home.teamCode")) + '</h2><p class="code">' + esc(me.team_code || "—") + '</p><p class="faint">' + esc(t("home.teamCodeHint")) + "</p></section>" : "") +
    '<section class="card"><h2>' + esc(t("prof.password")) + '</h2><div id="pm" class="msg"></div><form id="pf" novalidate>' +
    QVU.field("pw", t("f.newPassword"), { type: "password", ac: "new-password", max: 72, hint: t("f.passwordHint") }) +
    QVU.field("pw2", t("f.repeatPassword"), { type: "password", ac: "new-password", max: 72 }) +
    '<button class="btn btn-ghost" type="submit">' + esc(t("prof.changePassword")) + "</button></form></section></div></div>"
  );

  QVU.$("#f").addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = QVU.$("#f button");
    var body = { name: QVU.val("name"), locale: QVU.val("locale"), mute_optional_emails: QVU.$("#mute").checked };
    if (!body.name || body.name.length > 80) return QVU.msg("#m", t("err.name"), "bad");
    if (c && !QV.latinName(body.name)) return QVU.msg("#m", t("err.nameLatin"), "bad");
    if (QVI.CODES.indexOf(body.locale) < 0) body.locale = "en";
    if (c) {
      body.gender = QVU.val("gender"); body.age = Number(QVU.val("age")); body.whatsapp = QVU.val("wa") || null;
      if (body.gender !== "male" && body.gender !== "female") return QVU.msg("#m", t("err.gender"), "bad");
      if (!Number.isInteger(body.age) || body.age < 5 || body.age > 80) return QVU.msg("#m", t("err.age"), "bad");
      if (body.whatsapp && !/^\+?[0-9 ()-]{6,40}$/.test(body.whatsapp)) return QVU.msg("#m", t("err.whatsapp"), "bad");
    }
    QVU.busy(btn, true);
    var r = await QV.rest("profiles?id=eq." + me.id, { method: "PATCH", body: body, prefer: "return=minimal" });
    QVU.busy(btn, false);
    if (!r.ok) return QVU.msg("#m", t("err.generic"), "bad");
    QV.forgetMe();
    if (body.locale !== QVI.lang) { QVI.set(body.locale); return; }
    QVU.msg("#m", t("prof.saved"), "ok");
  });

  QVU.$("#pf").addEventListener("submit", async function (e) {
    e.preventDefault();
    var pw = QVU.$("#pw").value, btn = QVU.$("#pf button");
    if (pw.length < 8 || pw.length > 72) return QVU.msg("#pm", t("err.weak"), "bad");
    if (pw !== QVU.$("#pw2").value) return QVU.msg("#pm", t("err.mismatch"), "bad");
    QVU.busy(btn, true);
    var r = await QV.updatePassword(pw);
    QVU.busy(btn, false);
    if (!r.ok) return QVU.msg("#pm", t(r.err), "bad");
    QVU.$("#pw").value = ""; QVU.$("#pw2").value = "";
    QVU.msg("#pm", t("prof.passwordSaved"), "ok");
  });
});
