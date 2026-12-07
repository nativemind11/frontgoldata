/* announcements.html — everyone reads what is meant for him (RLS by audience); only the admin posts and deletes. */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc;
  var me = await QV.guard();
  var admin = me.role === "admin";
  QVU.shell(me, "announcements.html");
  var aud = ["all", "leaders", "qa", "contributors"];
  QVU.page(
    '<div class="page-head"><div><p class="eyebrow">' + esc(t("brand.sub")) + "</p><h1>" + esc(t("ann.h")) + '</h1><p class="muted">' + esc(t(admin ? "ann.leadAdmin" : "ann.lead")) + "</p></div></div>" +
    '<div class="' + (admin ? "grid-2" : "") + '">' +
    (admin ? '<section class="card"><h2>' + esc(t("ann.new")) + '</h2><div id="m" class="msg"></div><form id="f" novalidate>' +
      QVU.field("title", t("ann.title"), { max: 120, required: true }) +
      QVU.field("body", t("ann.body"), { textarea: true, max: 4000, required: true }) +
      QVU.field("aud", t("ann.audience"), { options: aud.map(function (a) { return [a, t("ann.aud." + a)]; }) }) +
      '<p class="faint">' + esc(t("ann.noEmailYet")) + "</p>" +
      '<button class="btn btn-primary" type="submit">' + esc(t("ann.post")) + "</button></form></section>" : "") +
    '<section class="card"><div id="lm" class="msg"></div><div id="list">' + QVU.loading() + "</div></section></div>"
  );
  async function load() {
    var r = await QV.rest("announcements?select=id,title,body,audience,created_at&order=created_at.desc&limit=100");
    var box = QVU.$("#list");
    if (!r.ok) { box.innerHTML = '<p class="msg bad">' + esc(t("err.generic")) + "</p>"; return; }
    var list = r.data || [];
    box.innerHTML = !list.length ? '<p class="faint">' + esc(t("ann.none")) + "</p>" : list.map(function (a) {
      return '<article class="ann"><h3>' + esc(a.title) + '</h3><p class="ann-body">' + esc(a.body) + '</p><div class="ann-meta"><span>' + esc(QVI.date(a.created_at, true)) + "</span>" +
        (admin ? '<span class="badge">' + esc(t("ann.aud." + a.audience)) + '</span><button class="btn btn-danger btn-sm" data-id="' + a.id + '">' + esc(t("ann.delete")) + "</button>" : "") + "</div></article>";
    }).join("");
  }
  if (admin) {
    QVU.$("#f").addEventListener("submit", async function (e) {
      e.preventDefault();
      var title = QVU.val("title"), body = QVU.val("body"), btn = QVU.$("#f button");
      if (!title || title.length > 120) return QVU.msg("#m", t("ann.errTitle"), "bad");
      if (!body || body.length > 4000) return QVU.msg("#m", t("ann.errBody"), "bad");
      QVU.busy(btn, true);
      var r = await QV.rest("announcements", { method: "POST", body: { title: title, body: body, audience: QVU.val("aud"), created_by: me.id }, prefer: "return=minimal" });
      QVU.busy(btn, false);
      if (!r.ok) return QVU.msg("#m", t("err.generic"), "bad");
      QVU.msg("#m", t("ann.posted"), "ok");
      QVU.$("#title").value = ""; QVU.$("#body").value = "";
      await load();
    });
    QVU.$("#list").addEventListener("click", async function (e) {
      var b = e.target.closest("button[data-id]");
      if (!b || !confirm(t("ann.confirmDelete"))) return;
      QVU.busy(b, true);
      var r = await QV.rest("announcements?id=eq." + b.dataset.id, { method: "DELETE", prefer: "return=minimal" });
      QVU.msg("#lm", t(r.ok ? "ann.deleted" : "err.generic"), r.ok ? "ok" : "bad");
      await load();
    });
  }
  await load();
});
