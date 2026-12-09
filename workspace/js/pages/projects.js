/* projects.html — voice projects. Admin creates and links; leader and contributor read through my_projects(). */
QVU.boot(async function () {
  var esc = QVU.esc, me = await QV.guard(), admin = me.role === "admin";
  var ar = document.documentElement.lang === "ar";
  function L(a, e) { return ar ? a : e; }
  var ST = { draft: L("مسودة", "Draft"), active: L("شغال", "Active"), paused: L("متوقف", "Paused"), closed: L("مقفول", "Closed") };
  var CN = { in_progress: L("بيتسجل", "In progress"), submitted: L("اتسلم", "Submitted"), reviewing: L("بيتراجع", "In review"),
    approved: L("مقبول", "Approved"), rejected: L("مرفوض", "Rejected"), expired: L("انتهى", "Expired") };
  QVU.shell(me, "projects.html");
  QVU.page('<div class="page-head"><div><h1>' + L("المشاريع", "Projects") + '</h1></div></div><div id="m" class="msg"></div>' +
    (admin ? '<section class="card"><h2>' + L("مشروع صوت جديد", "New voice project") + '</h2><form id="f" novalidate>' +
      QVU.field("title", L("العنوان", "Title"), { max: 120, required: true }) +
      QVU.field("desc", L("الوصف", "Description"), { textarea: true, max: 4000 }) +
      '<label for="due">' + L("آخر ميعاد", "Deadline") + '</label> <input id="due" type="date"> ' +
      '<button class="btn btn-primary" type="submit">' + L("إنشاء", "Create") + "</button></form></section>" : "") +
    '<div id="list">' + QVU.loading() + "</div>");
  function fail() { QVU.msg("#m", L("حصلت مشكلة، حاول تاني.", "Something went wrong, try again."), "bad"); }
  function options(list, sel) {
    return list.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === sel ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("");
  }
  function card(p, free) {
    var counts = Object.keys(p.counts).map(function (k) { return '<span class="badge">' + esc(CN[k] || k) + ": " + p.counts[k] + "</span>"; }).join(" ");
    var open = me.role === "contributor" ? "tasks.html" + (p.task_id ? "?task=" + p.task_id : "") : admin ? (p.task_id ? "edit-task.html?id=" + p.task_id : "publish-task.html?project=" + p.id + "&title=" + encodeURIComponent(p.title)) : "dashboard-leader.html";
    return '<section class="card" data-id="' + p.id + '"><h2>' + esc(p.title) + '</h2><p class="faint">' + esc(p.ref) + " · " + esc(ST[p.status]) +
      (p.deadline ? " · " + esc(QVI.date(p.deadline)) : "") + (p.rate ? " · " + L("سعرك", "Rate") + " $" + esc(String(p.rate)) : "") +
      '</p><p class="ann-body">' + esc(p.description) + "</p><p>" + counts + (p.quantity ? " " + L("المطلوب", "Target") + ": " + p.quantity : "") + "</p>" +
      (admin ? '<p><button class="btn btn-sm" data-edit>' + L("تعديل", "Edit") + '</button> <select data-f="status">' + options(Object.keys(ST).map(function (k) { return [k, ST[k]]; }), p.status) + "</select> " +
        (p.task_id ? esc(p.task_title) : '<select data-f="studio_task_id">' + options([["", L("اربط تاسك من الاستوديو", "Link a Studio task")]].concat(free.map(function (t) { return [t.id, t.title]; }))) + "</select>") + "</p>" : "") +
      '<a class="btn btn-primary btn-sm" href="../studio/' + open + '">' +
      (admin && !p.task_id ? L("جهّز التسجيل", "Set up recording") : L("افتح في الاستوديو", "Open in Studio")) + "</a></section>";
  }
  async function load() {
    var r = await QV.rest("rpc/my_projects", { method: "POST", body: {} });
    var t = admin ? await QV.rest("rpc/admin_studio_tasks", { method: "POST", body: {} }) : { ok: true, data: [] };
    if (!r.ok || !t.ok) { QVU.$("#list").innerHTML = ""; return fail(); }
    QVU.$("#list").innerHTML = (r.data || []).map(function (p) { return card(p, t.data || []); }).join("") ||
      '<p class="faint">' + L("مفيش مشاريع لسه.", "No projects yet.") + "</p>";
  }
  if (admin) {
    QVU.$("#f").addEventListener("submit", async function (e) {
      e.preventDefault();
      var title = QVU.val("title"), btn = QVU.$("#f button");
      if (!title) return QVU.msg("#m", L("اكتب العنوان.", "Enter a title."), "bad");
      QVU.busy(btn, true);
      var r = await QV.rest("projects", { method: "POST", body: { title: title, description: QVU.val("desc"), deadline: QVU.val("due") || null }, prefer: "return=minimal" });
      QVU.busy(btn, false);
      if (!r.ok) return fail();
      e.target.reset(); await load();
    });
    QVU.$("#list").addEventListener("click", async function (e) {
      var b = e.target.closest("[data-edit]");
      if (!b) return;
      var box = b.closest("[data-id]");
      var title = prompt(L("العنوان", "Title"), box.querySelector("h2").textContent);
      if (title === null || !title.trim()) return;
      var desc = prompt(L("الوصف", "Description"), box.querySelector(".ann-body").textContent);
      if (desc === null) return;
      var r = await QV.rest("projects?id=eq." + box.dataset.id, { method: "PATCH", body: { title: title.trim().slice(0, 120), description: desc.slice(0, 4000) }, prefer: "return=minimal" });
      if (!r.ok) fail();
      await load();
    });
    QVU.$("#list").addEventListener("change", async function (e) {
      var s = e.target, key = s.dataset.f;
      if (!key || !s.value) return;
      if (s.value === "closed" && !confirm(L("قفل المشروع هيقفل التاسك كمان. متأكد؟", "Closing also closes the Studio task. Continue?"))) return load();
      var body = {}; body[key] = s.value;
      var r = await QV.rest("projects?id=eq." + s.closest("[data-id]").dataset.id, { method: "PATCH", body: body, prefer: "return=minimal" });
      if (!r.ok) fail();
      await load();
    });
  }
  await load();
});
