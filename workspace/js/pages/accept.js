/* accept-invite.html?token=... — a leader or QA reviewer invited by the admin.
   1) preview (who is this for), 2) name + password, 3) the API creates the account (role from the invitation),
   4) we sign in with the same password and continue. */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc, q = new URLSearchParams(location.search);
  var token = String(q.get("token") || "");
  QVU.authPage(QVU.loading());
  if (!/^[0-9a-f]{64}$/.test(token)) return fail(t("api.invalid_token"));

  var pv = await QV.api("/invitations/preview?token=" + encodeURIComponent(token), { public: true });
  if (!pv.ok) return fail(QVU.apiErr(pv), pv.data && pv.data.code);
  var inv = pv.data;
  if (!QV.st.get("qv.lang") && inv.locale && QVI.CODES.indexOf(inv.locale) > -1 && inv.locale !== QVI.lang) { QVI.set(inv.locale); return; }

  QVU.authPage(
    '<p class="eyebrow">' + esc(t("accept.eyebrow")) + "</p><h1>" + esc(t("accept.h")) + "</h1>" +
    '<p class="muted">' + esc(t("accept.lead", { role: QVU.roleLabel(inv.role) })) + "</p>" +
    '<div id="m" class="msg"></div><form id="f" novalidate>' +
    QVU.field("email", t("f.email"), { type: "email", ltr: true, value: inv.email, readonly: true, hint: t("accept.expires", { date: QVI.date(inv.expires_at, true) }) }) +
    QVU.field("name", t("f.name"), { ac: "name", max: 80, required: true }) +
    QVU.field("pw", t("f.password"), { type: "password", ac: "new-password", max: 72, required: true, hint: t("f.passwordHint") }) +
    QVU.field("pw2", t("f.repeatPassword"), { type: "password", ac: "new-password", max: 72, required: true }) +
    '<button class="btn btn-primary btn-block" type="submit">' + esc(t("accept.btn")) + "</button></form>"
  );
  QVU.$("#f").addEventListener("submit", async function (e) {
    e.preventDefault();
    var name = QVU.val("name"), pw = QVU.$("#pw").value, btn = QVU.$("#f button");
    if (!name || name.length > 80) return QVU.msg("#m", t("err.name"), "bad");
    if (pw.length < 8 || pw.length > 72) return QVU.msg("#m", t("err.weak"), "bad");
    if (pw !== QVU.$("#pw2").value) return QVU.msg("#m", t("err.mismatch"), "bad");
    QVU.busy(btn, true);
    var r = await QV.api("/invitations/accept", { method: "POST", public: true, body: { token: token, name: name, password: pw } });
    if (!r.ok) { QVU.busy(btn, false); return QVU.msg("#m", QVU.apiErr(r), "bad"); }
    var s = await QV.signIn(inv.email, pw);
    if (!s.ok) { QV.go("signin.html", { why: "invited", email: inv.email }); return; }
    QV.forgetMe();
    QV.go("index.html");
  });

  function fail(text, code) {
    var signin = code === "invitation_used" || code === "account_exists";
    QVU.authPage("<h1>" + esc(t("accept.h")) + '</h1><p class="msg bad">' + esc(text) + "</p>" +
      '<div class="auth-links"><a href="signin.html">' + esc(t(signin ? "signin.btn" : "common.backToSignin")) + "</a></div>");
  }
});
