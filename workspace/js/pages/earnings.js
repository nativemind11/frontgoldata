/* earnings.html — contributor: My earnings; leader: My commission; admin: Payouts. RLS decides which rows come back. */
QVU.boot(async function () {
  var esc = QVU.esc, me = await QV.guard(), admin = me.role === "admin", leader = me.role === "leader";
  var ar = document.documentElement.lang === "ar";
  function L(a, e) { return ar ? a : e; }
  var ST = { pending: L("مستني القبول", "Pending"), confirmed: L("مؤكد", "Confirmed"), paid: L("اتدفع", "Paid"), void: L("ملغي", "Void") };
  var title = admin ? L("المدفوعات", "Payouts") : leader ? L("عمولتي", "My commission") : L("أرباحي", "My earnings");
  QVU.shell(me, "earnings.html");
  var opts = [["", L("الكل", "All")]].concat(Object.keys(ST).map(function (k) { return [k, ST[k]]; }));
  QVU.page('<div class="page-head"><div><h1>' + title + '</h1></div></div><div id="m" class="msg"></div><section class="card">' +
    (admin ? '<p><input id="who" placeholder="' + L("الاسم أو الإيميل", "Name or email") + '"> <input id="month" type="month"> <select id="state">' +
      opts.map(function (o) { return '<option value="' + o[0] + '">' + o[1] + "</option>"; }).join("") + "</select></p>" +
      '<p><input id="ref" maxlength="60" placeholder="' + L("رقم التحويل", "Payment reference") + '"> <button class="btn btn-primary" id="pay">' + L("علّم المختار كمدفوع", "Mark selected paid") +
      '</button> <button class="btn btn-sm" id="csv">CSV</button></p>' : "") +
    '<p id="sum"></p><div id="list" style="overflow-x:auto">' + QVU.loading() + "</div></section>");
  var rows = [], people = {}, shown = [];
  async function all(path) {
    var out = [], r;
    do {
      r = await QV.rest(path + "&limit=1000&offset=" + out.length);
      if (!r.ok) throw new Error("load");
      out = out.concat(r.data);
    } while (r.data.length === 1000);
    return out;
  }
  function name(id) { return people[id] ? people[id].name || people[id].email : "—"; }
  function money(n) { return "$" + (n / 100).toFixed(2); }
  function table(head, body) {
    return '<table class="table"><thead><tr>' + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead><tbody>" + body.join("") + "</tbody></table>";
  }
  function td(cells) { return "<tr>" + cells.map(function (c) { return "<td>" + c + "</td>"; }).join("") + "</tr>"; }
  function draw() {
    var q = admin ? QVU.val("who").toLowerCase() : "", month = admin ? QVU.val("month") : "", state = admin ? QVU.val("state") : "";
    shown = rows.filter(function (x) {
      var p = people[x.profile_id] || {};
      return (!q || (p.name + " " + p.email).toLowerCase().indexOf(q) >= 0) && (!month || (x.confirmed_at || x.created_at).slice(0, 7) === month) && (!state || x.state === state);
    });
    var tot = { pending: 0, confirmed: 0, paid: 0 };
    shown.forEach(function (x) { if (x.state in tot) tot[x.state] += Math.round(x.amount * 100); });
    QVU.$("#sum").innerHTML = Object.keys(tot).map(function (k) { return '<span class="badge">' + ST[k] + ": " + money(tot[k]) + "</span>"; }).join(" ");
    if (!shown.length) { QVU.$("#list").innerHTML = '<p class="faint">' + L("مفيش حاجة لسه.", "Nothing yet.") + "</p>"; return; }
    if (admin) {
      QVU.$("#list").innerHTML = table(["", L("الشخص", "Person"), L("التاسك", "Task"), L("المبلغ", "Amount"), L("الحالة", "State"), L("المرجع", "Reference")], shown.map(function (x) {
        return td([x.state === "confirmed" ? '<input type="checkbox" value="' + x.id + '">' : "", esc(name(x.profile_id)), esc(x.task_title), "$" + esc(String(x.amount)), ST[x.state], esc(x.payout_ref || "")]);
      }));
      return;
    }
    var g = {};
    shown.forEach(function (x) {
      if (x.state === "void") return;
      var k = x.task_id + x.state + (leader ? x.member_id : "") + x.amount;
      g[k] = g[k] || { x: x, n: 0 }; g[k].n++;
    });
    var head = [L("التاسك", "Task")].concat(leader ? [L("العضو", "Member")] : [], [L("الحالة", "State"), L("العدد × المبلغ", "Count × amount"), L("الإجمالي", "Total")]);
    QVU.$("#list").innerHTML = table(head, Object.keys(g).map(function (k) {
      var x = g[k].x, n = g[k].n;
      return td([esc(x.task_title)].concat(leader ? [esc(name(x.member_id))] : [], [ST[x.state], n + " × $" + esc(String(x.amount)), money(n * Math.round(x.amount * 100))]));
    }));
  }
  async function load() {
    try {
      var q = "earnings_ledger?select=*&order=created_at.desc,id" + (admin ? "" : "&profile_id=eq." + me.id);
      rows = await all(q);
      (await all("profiles?select=id,name,email&order=id")).forEach(function (p) { people[p.id] = p; });
      draw();
    } catch (e) { QVU.$("#list").innerHTML = ""; QVU.msg("#m", L("حصلت مشكلة، حاول تاني.", "Something went wrong, try again."), "bad"); }
  }
  if (admin) {
    ["#who", "#month", "#state"].forEach(function (s) { QVU.$(s).addEventListener("input", draw); });
    QVU.$("#pay").addEventListener("click", async function () {
      var ids = Array.prototype.map.call(document.querySelectorAll("#list input:checked"), function (c) { return c.value; });
      var ref = QVU.val("ref"), btn = this;
      if (!ids.length || ids.length > 200 || !ref) return QVU.msg("#m", L("اختار من 1 لـ 200 صف واكتب رقم التحويل.", "Select 1 to 200 rows and enter a reference."), "bad");
      if (!confirm(L("تأكيد الدفع؟ مفيش رجوع من الشاشة دي.", "Mark as paid? This cannot be undone here."))) return;
      QVU.busy(btn, true);
      var r = await QV.api("/payouts", { method: "POST", body: { ids: ids, ref: ref } });
      QVU.busy(btn, false);
      await load();
      if (!r.ok) return QVU.msg("#m", L("متسجلش، حاول تاني.", "Not saved, try again."), "bad");
      QVU.msg("#m", L("اتسجل: ", "Marked: ") + r.data.paid + (r.data.mailFailed ? L(" · إيميلات ما اتبعتتش: ", " · emails not sent: ") + r.data.mailFailed : ""), "ok");
    });
    QVU.$("#csv").addEventListener("click", function () {
      function cell(v) { v = String(v == null ? "" : v); if (/^[=+\-@\t\r]/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; }
      var lines = [["name", "email", "role", "task", "amount_usd", "state", "confirmed_at", "paid_at", "reference"]].concat(shown.map(function (x) {
        var p = people[x.profile_id] || {};
        return [p.name, p.email, x.role, x.task_title, x.amount, x.state, x.confirmed_at, x.paid_at, x.payout_ref];
      }));
      var a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob(["\ufeff" + lines.map(function (l) { return l.map(cell).join(","); }).join("\r\n")], { type: "text/csv" }));
      a.download = "questverse-payouts.csv"; a.click();
    });
  }
  await load();
});
