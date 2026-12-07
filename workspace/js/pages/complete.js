/* complete-profile.html — shown before any other page while a needed field is missing:
   everybody needs a name; a contributor also needs gender and age (the Studio quotas use them). */
QVU.boot(async function () {
  var t = QVU.t, esc = QVU.esc, q = new URLSearchParams(location.search);
  var me = await QV.guard();
  var next = QV.safeNext(q.get("next"));
  if (!QV.needsProfile(me)) { QV.go(next || "index.html"); return; }
  var c = me.role === "contributor";
  QVU.authPage(
    '<p class="eyebrow">' + esc(t("complete.eyebrow")) + "</p><h1>" + esc(t("complete.h")) + '</h1><p class="muted">' + esc(t(c ? "complete.leadC" : "complete.lead")) + "</p>" +
    '<div id="m" class="msg"></div><form id="f" novalidate>' +
    QVU.field("name", t("f.name"), { ac: "name", ltr: c, max: c ? 60 : 80, required: true, value: me.name || "", hint: c ? t("f.nameLatinHint") : undefined }) +
    (c ? '<div class="row">' +
      QVU.field("gender", t("f.gender"), { required: true, value: me.gender || "", options: [["", t("f.choose")], ["male", t("gender.male")], ["female", t("gender.female")]] }) +
      QVU.field("age", t("f.age"), { type: "number", min: 5, maxv: 80, required: true, ltr: true, value: me.age == null ? "" : me.age }) + "</div>" +
      QVU.field("wa", t("f.whatsapp"), { type: "tel", ltr: true, max: 40, optional: true, value: me.whatsapp || "" }) : "") +
    '<button class="btn btn-primary btn-block" type="submit">' + esc(t("complete.btn")) + "</button></form>" +
    '<div class="auth-links"><a href="#" id="out">' + esc(t("nav.signOut")) + "</a></div>"
  );
  QVU.$("#out").addEventListener("click", async function (e) { e.preventDefault(); await QV.signOut(); location.replace("signin.html"); });
  QVU.$("#f").addEventListener("submit", async function (e) {
    e.preventDefault();
    var btn = QVU.$("#f button"), body = { name: QVU.val("name") };
    if (!body.name || body.name.length > 80) return QVU.msg("#m", t("err.name"), "bad");
    if (c && !QV.latinName(body.name)) return QVU.msg("#m", t("err.nameLatin"), "bad");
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
    QV.go(next || "index.html");
  });
});
