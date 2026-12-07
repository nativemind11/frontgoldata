/* invitations.html — admin only. Invite a leader or a QA reviewer (contributors sign up by themselves),
   list with status, resend (new link, new 7 days), cancel (not after it was accepted). All through the Workspace API. */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc;
  var me = await QV.guard(["admin"]);
  QVU.shell(me, "invitations.html");
  QVU.page(
    '<div class="page-head"><div><p class="eyebrow">' + esc(t("brand.sub")) + "</p><h1>" + esc(t("inv.h")) + '</h1><p class="muted">' + esc(t("inv.lead")) + "</p></div></div>" +
    '<div class="grid-2"><section class="card"><h2>' + esc(t("inv.new")) + '</h2><div id="m" class="msg"></div><form id="f" novalidate>' +
    QVU.field("email", t("f.email"), { type: "email", ltr: true, max: 254, required: true }) +
    '<div class="row">' +
    QVU.field("role", t("team.col.role"), { options: [["leader", QVU.roleLabel("leader")], ["qa", QVU.roleLabel("qa")]] }) +
    QVU.field("locale", t("inv.language"), { value: QVI.lang, options: QVI.LANGS.map(function (l) { return [l.code, l.label]; }) }) +
    "</div>" + '<p class="faint">' + esc(t("inv.note")) + "</p>" +
    '<button class="btn btn-primary" type="submit">' + esc(t("inv.send")) + "</button></form></section>" +
    '<section><div class="toolbar"><select id="fs" class="select-sm" aria-label="' + esc(t("team.filterStatus")) + '"><option value="">' + esc(t("inv.all")) + "</option>" +
    ["pending", "expired", "accepted"].map(function (s) { return '<option value="' + s + '">' + esc(t("inv.status." + s)) + "</option>"; }).join("") +
    '</select></div><div id="lm" class="msg"></div><div class="table-wrap" id="tbl">' + QVU.loading() + "</div></section></div>"
  );
  var items = [];
  async function load() {
    var r = await QV.api("/invitations");
    if (!r.ok) { QVU.$("#tbl").innerHTML = '<p class="empty">' + esc(QVU.apiErr(r)) + "</p>"; return; }
    items = r.data.invitations || [];
    draw();
  }
  function draw() {
    var fs = QVU.val("fs");
    var list = items.filter(function (i) { return !fs || i.status === fs; });
    if (!list.length) { QVU.$("#tbl").innerHTML = '<p class="empty">' + esc(t("inv.none")) + "</p>"; return; }
    var cls = { pending: "warn", expired: "bad", accepted: "ok" };
    QVU.$("#tbl").innerHTML = "<table><thead><tr><th>" + esc(t("f.email")) + "</th><th>" + esc(t("team.col.role")) + "</th><th>" + esc(t("inv.col.status")) + "</th><th>" + esc(t("inv.col.date")) + "</th><th></th></tr></thead><tbody>" +
      list.map(function (i) {
        var when = i.status === "accepted" ? t("inv.acceptedOn", { date: QVI.date(i.accepted_at) }) : i.status === "pending" ? t("inv.expiresOn", { date: QVI.date(i.expires_at) }) : t("inv.expiredOn", { date: QVI.date(i.expires_at) });
        var acts = i.status === "accepted" ? "" : '<div class="actions"><button class="btn btn-ghost btn-sm" data-act="resend" data-id="' + i.id + '">' + esc(t("inv.resend")) + "</button>" +
          '<button class="btn btn-danger btn-sm" data-act="cancel" data-id="' + i.id + '">' + esc(t("inv.cancel")) + "</button></div>";
        return '<tr><td class="ltr">' + esc(i.email) + "</td><td>" + QVU.roleBadge(i.role) + '</td><td><span class="badge ' + cls[i.status] + '">' + esc(t("inv.status." + i.status)) + "</span></td>" +
          '<td class="faint">' + esc(when) + "</td><td>" + acts + "</td></tr>";
      }).join("") + "</tbody></table>";
  }
  QVU.$("#fs").addEventListener("change", draw);

  QVU.$("#f").addEventListener("submit", async function (e) {
    e.preventDefault();
    var email = QVU.val("email").toLowerCase(), btn = QVU.$("#f button");
    if (!QV.EMAIL_RE.test(email)) return QVU.msg("#m", t("err.email"), "bad");
    QVU.busy(btn, true);
    var r = await QV.api("/invitations", { method: "POST", body: { email: email, role: QVU.val("role"), locale: QVU.val("locale") } });
    QVU.busy(btn, false);
    if (!r.ok) return QVU.msg("#m", QVU.apiErr(r), "bad");
    if (r.data.emailSent === false) QVU.msg("#m", t("api.email_failed"), "info");
    else { QVU.msg("#m", t("inv.sent", { email: email }), "ok"); QVU.$("#email").value = ""; }
    await load();
  });

  QVU.$("#tbl").addEventListener("click", async function (e) {
    var b = e.target.closest("button[data-act]");
    if (!b) return;
    var inv = items.filter(function (i) { return i.id === b.dataset.id; })[0];
    var cancel = b.dataset.act === "cancel";
    if (cancel && !confirm(t("inv.confirmCancel", { email: inv.email }))) return;
    QVU.busy(b, true);
    var r = cancel ? await QV.api("/invitations/" + inv.id, { method: "DELETE" }) : await QV.api("/invitations/" + inv.id + "/resend", { method: "POST" });
    if (!r.ok) QVU.msg("#lm", QVU.apiErr(r), "bad");
    else if (!cancel && r.data.emailSent === false) QVU.msg("#lm", t("api.email_failed"), "info");
    else QVU.msg("#lm", t(cancel ? "inv.cancelled" : "inv.resent", { email: inv.email }), "ok");
    await load();
  });
  await load();
});
