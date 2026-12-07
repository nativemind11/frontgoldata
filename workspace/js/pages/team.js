/* team.html — admin: everybody, with role / leader / suspend-restore through the Workspace API.
   leader: his own team only (RLS returns nothing else), read only. */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc;
  var me = await QV.guard(["admin", "leader"]);
  var admin = me.role === "admin";
  QVU.shell(me, "team.html");
  QVU.page(
    '<div class="page-head"><div><p class="eyebrow">' + esc(t("brand.sub")) + "</p><h1>" + esc(t(admin ? "team.h" : "team.myH")) + '</h1><p class="muted">' + esc(t(admin ? "team.lead" : "team.myLead")) + "</p></div></div>" +
    '<div id="m" class="msg"></div>' +
    '<div class="toolbar"><input id="q" type="search" placeholder="' + esc(t("team.search")) + '" aria-label="' + esc(t("team.search")) + '">' +
    (admin ? '<select id="fr" class="select-sm" aria-label="' + esc(t("team.filterRole")) + '"><option value="">' + esc(t("team.allRoles")) + "</option>" +
      ["admin", "leader", "qa", "contributor"].map(function (r) { return '<option value="' + r + '">' + esc(QVU.roleLabel(r)) + "</option>"; }).join("") +
      '<option value="unassigned">' + esc(t("team.unassigned")) + "</option></select>" : "") +
    '<select id="fs" class="select-sm" aria-label="' + esc(t("team.filterStatus")) + '"><option value="">' + esc(t("team.allStatus")) + '</option><option value="active">' + esc(t("status.active")) + '</option><option value="suspended">' + esc(t("status.suspended")) + "</option></select></div>" +
    '<div class="table-wrap" id="tbl">' + QVU.loading() + "</div>"
  );
  var rows = [], leaders = [];

  async function load() {
    var path = admin
      ? "profiles?select=id,email,name,role,status,leader_id,team_code,gender,age,whatsapp,created_at&order=created_at.desc&limit=2000"
      : "profiles?select=id,email,name,role,status,gender,age,whatsapp,created_at&role=eq.contributor&leader_id=eq." + me.id + "&order=created_at.desc&limit=2000";
    var r = await QV.rest(path);
    if (!r.ok) { QVU.$("#tbl").innerHTML = '<p class="empty">' + esc(t("err.generic")) + "</p>"; return; }
    rows = r.data || [];
    leaders = rows.filter(function (p) { return p.role === "leader" && p.status === "active"; });
    draw();
  }

  function draw() {
    var q = QVU.val("q").toLowerCase(), fr = admin ? QVU.val("fr") : "", fs = QVU.val("fs");
    var list = rows.filter(function (p) {
      if (q && (String(p.name || "") + " " + p.email).toLowerCase().indexOf(q) < 0) return false;
      if (fr === "unassigned" && !(p.role === "contributor" && !p.leader_id)) return false;
      if (fr && fr !== "unassigned" && p.role !== fr) return false;
      if (fs && p.status !== fs) return false;
      return true;
    });
    if (!list.length) { QVU.$("#tbl").innerHTML = '<p class="empty">' + esc(t(rows.length ? "team.noMatch" : admin ? "team.empty" : "team.myEmpty")) + "</p>"; return; }
    var head = admin
      ? ["team.col.person", "team.col.role", "team.col.leader", "team.col.status", "team.col.joined", ""]
      : ["team.col.person", "f.gender", "f.age", "f.whatsapp", "team.col.status", "team.col.joined"];
    QVU.$("#tbl").innerHTML = "<table><thead><tr>" + head.map(function (h) { return "<th>" + (h ? esc(t(h)) : "") + "</th>"; }).join("") + "</tr></thead><tbody>" +
      list.map(admin ? rowAdmin : rowLeader).join("") + "</tbody></table>";
  }
  function person(p) { return "<strong>" + esc(p.name || "—") + '</strong><br><span class="faint ltr">' + esc(p.email) + "</span>"; }
  function statusBadge(s) { return '<span class="badge ' + (s === "active" ? "ok" : "bad") + '">' + esc(t("status." + s)) + "</span>"; }
  function rowLeader(p) {
    return "<tr><td>" + person(p) + "</td><td>" + esc(p.gender ? t("gender." + p.gender) : "—") + "</td><td>" + esc(p.age == null ? "—" : QVI.num(p.age)) + "</td>" +
      '<td class="ltr">' + esc(p.whatsapp || "—") + "</td><td>" + statusBadge(p.status) + "</td><td>" + esc(QVI.date(p.created_at)) + "</td></tr>";
  }
  function rowAdmin(p) {
    var locked = p.role === "admin" || p.id === me.id;
    var role = locked ? QVU.roleBadge(p.role) :
      '<select class="select-sm" data-act="role" data-id="' + p.id + '" aria-label="' + esc(t("team.col.role")) + '">' + ["leader", "qa", "contributor"].map(function (r) {
        return '<option value="' + r + '"' + (r === p.role ? " selected" : "") + ">" + esc(QVU.roleLabel(r)) + "</option>"; }).join("") + "</select>";
    var lead = "—";
    if (p.role === "contributor") {
      lead = '<select class="select-sm" data-act="leader" data-id="' + p.id + '" aria-label="' + esc(t("team.col.leader")) + '"><option value="">' + esc(t("team.noLeader")) + "</option>" +
        leaders.map(function (l) { return '<option value="' + l.id + '"' + (l.id === p.leader_id ? " selected" : "") + ">" + esc(l.name || l.email) + "</option>"; }).join("") + "</select>";
    } else if (p.role === "leader" && p.team_code) {
      lead = '<span class="faint">' + esc(t("team.code")) + '</span> <span class="ltr">' + esc(p.team_code) + "</span>";
    }
    var act = locked ? "" : p.status === "active"
      ? '<button class="btn btn-danger btn-sm" data-act="suspend" data-id="' + p.id + '">' + esc(t("team.suspend")) + "</button>"
      : '<button class="btn btn-ghost btn-sm" data-act="restore" data-id="' + p.id + '">' + esc(t("team.restore")) + "</button>";
    return "<tr><td>" + person(p) + "</td><td>" + role + "</td><td>" + lead + "</td><td>" + statusBadge(p.status) + "</td><td>" + esc(QVI.date(p.created_at)) + "</td><td>" + act + "</td></tr>";
  }

  ["q", "fs"].concat(admin ? ["fr"] : []).forEach(function (id) { QVU.$("#" + id).addEventListener("input", draw); });

  if (admin) {
    var tbl = QVU.$("#tbl");
    var find = function (id) { return rows.filter(function (p) { return p.id === id; })[0]; };
    tbl.addEventListener("change", async function (e) {
      var s = e.target.closest("select[data-act]");
      if (!s) return;
      var p = find(s.dataset.id), who = p.name || p.email, r;
      if (s.dataset.act === "role") {
        if (!confirm(t(p.role === "leader" ? "team.confirmRoleLeader" : "team.confirmRole", { name: who, role: QVU.roleLabel(s.value) }))) { draw(); return; }
        s.disabled = true;
        r = await QV.api("/accounts/" + p.id + "/role", { method: "POST", body: { role: s.value } });
      } else {
        s.disabled = true;
        r = await QV.api("/accounts/" + p.id + "/leader", { method: "POST", body: { leader_id: s.value || null } });
      }
      done(r, s.dataset.act === "role" ? "team.roleSaved" : "team.leaderSaved");
    });
    tbl.addEventListener("click", async function (e) {
      var b = e.target.closest("button[data-act]");
      if (!b) return;
      var p = find(b.dataset.id), suspend = b.dataset.act === "suspend";
      if (!confirm(t(suspend ? "team.confirmSuspend" : "team.confirmRestore", { name: p.name || p.email }))) return;
      QVU.busy(b, true);
      var r = await QV.api("/accounts/" + p.id + "/status", { method: "POST", body: { status: suspend ? "suspended" : "active" } });
      done(r, suspend ? "team.suspended" : "team.restored");
    });
  }
  async function done(r, okKey) {
    if (r.ok) QVU.msg("#m", t(okKey) + (r.data && r.data.emailSent === false && r.data.changed ? " " + t("team.noEmail") : ""), "ok");
    else QVU.msg("#m", QVU.apiErr(r), "bad");
    await load();
  }
  await load();
});
