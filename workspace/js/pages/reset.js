/* reset-password.html — step 1: ask for the email (Supabase sends the link).
   step 2: the link comes back here (?auth=recovery&code=...), the session is opened and the person picks a new password. */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc, q = new URLSearchParams(location.search);
  var mode = "ask", first = null;
  if (q.get("code")) {
    var x = await QV.exchange(q.get("code"));
    history.replaceState(null, "", location.pathname + "?step=new");
    if (x.ok) mode = "new"; else first = [t(x.err === "err.otherDevice" ? "reset.otherDevice" : x.err), "bad"];
  } else if (q.get("error") || /^#error=/.test(location.hash)) {
    first = [t("err.linkExpired"), "bad"];
    history.replaceState(null, "", location.pathname);
  } else if (q.get("step") === "new" && (await QV.session())) {
    mode = "new";
  }

  if (mode === "new") {
    QVU.authPage(
      "<h1>" + esc(t("reset.newH")) + '</h1><p class="muted">' + esc(t("reset.newLead")) + "</p>" +
      '<div id="m" class="msg"></div><form id="f" novalidate>' +
      QVU.field("pw", t("f.newPassword"), { type: "password", ac: "new-password", max: 72, required: true, hint: t("f.passwordHint") }) +
      QVU.field("pw2", t("f.repeatPassword"), { type: "password", ac: "new-password", max: 72, required: true }) +
      '<button class="btn btn-primary btn-block" type="submit">' + esc(t("reset.save")) + "</button></form>"
    );
    QVU.$("#f").addEventListener("submit", async function (e) {
      e.preventDefault();
      var pw = QVU.$("#pw").value, btn = QVU.$("#f button");
      if (pw.length < 8 || pw.length > 72) return QVU.msg("#m", t("err.weak"), "bad");
      if (pw !== QVU.$("#pw2").value) return QVU.msg("#m", t("err.mismatch"), "bad");
      QVU.busy(btn, true);
      var r = await QV.updatePassword(pw);
      QVU.busy(btn, false);
      if (!r.ok) return QVU.msg("#m", t(r.err), "bad");
      QVU.$("#f").hidden = true;
      QVU.msg("#m", t("reset.done"), "ok");
      setTimeout(function () { QV.go("index.html"); }, 1500);
    });
    return;
  }

  QVU.authPage(
    "<h1>" + esc(t("reset.h")) + '</h1><p class="muted">' + esc(t("reset.lead")) + "</p>" +
    '<div id="m" class="msg"></div><form id="f" novalidate>' +
    QVU.field("email", t("f.email"), { type: "email", ac: "email", ltr: true, max: 254, required: true }) +
    '<button class="btn btn-primary btn-block" type="submit">' + esc(t("reset.send")) + "</button></form>" +
    '<div class="auth-links"><a href="signin.html">' + esc(t("common.backToSignin")) + "</a></div>"
  );
  if (first) QVU.msg("#m", first[0], first[1]);
  QVU.$("#f").addEventListener("submit", async function (e) {
    e.preventDefault();
    var email = QVU.val("email").toLowerCase(), btn = QVU.$("#f button");
    if (!QV.EMAIL_RE.test(email)) return QVU.msg("#m", t("err.email"), "bad");
    QVU.busy(btn, true);
    var r = await QV.recover(email);
    QVU.busy(btn, false);
    // Rate limit and config problems are shown; anything else gets the same neutral answer (no account probing).
    if (!r.ok && (r.err === "err.rate" || r.err === "err.config" || r.err === "err.offline")) return QVU.msg("#m", t(r.err), "bad");
    QVU.$("#f").hidden = true;
    QVU.msg("#m", t("reset.sent", { email: email }), "ok");
  });
});
