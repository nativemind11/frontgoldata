/* Questverse Workspace — sign-in and data layer. No library: talks to Supabase Auth and REST over HTTPS with the
   PUBLISHABLE key only, and to the Workspace API (/api/workspace/*) with the person's access token.
   - Email links (sign-up confirmation, password reset) use PKCE: the verifier stays in this browser.
   - The role is NEVER sent from here: the database sign-up trigger decides it (contributor, or the invitation's role).
   - The session is kept in localStorage "qv.session" so the Studio (same origin, item 2) can read it. */
(function () {
  "use strict";
  var C = window.QV_CONFIG || {};
  var SK = "qv.session", PK = "qv.pkce";
  var st = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var trim = function (s) { return String(s || "").replace(/\/+$/, ""); };

  // Address of this Workspace folder (no trailing slash): config, else the current page's folder.
  function base() {
    if (C.workspaceUrl) return trim(C.workspaceUrl);
    var p = location.pathname.replace(/[^/]*$/, "");
    return trim(location.origin + p);
  }
  function url(page, params) {
    var q = params ? new URLSearchParams(params).toString() : "";
    return page + (q ? "?" + q : "");
  }
  function go(page, params) { location.replace(url(page, params)); }

  // `next` may only point inside this site (relative path or same origin), never to another site.
  function safeNext(n) {
    if (!n || typeof n !== "string" || n.length > 500) return null;
    if (/^\s*(javascript|data|vbscript):/i.test(n) || /^\/\\|^\\\\|^\/\//.test(n)) return null;
    try {
      var u = new URL(n, location.href);
      if (u.origin !== location.origin) return null;
      return u.pathname + u.search + u.hash;
    } catch (e) { return null; }
  }

  // ---------- HTTP to Supabase ----------
  function configured() { return !!(C.supabaseUrl && C.supabaseKey); }
  async function sb(path, o) {
    o = o || {};
    if (!configured()) return { ok: false, status: 0, data: {}, cfg: true };
    var ac = new AbortController(), timer = setTimeout(function () { ac.abort(); }, 15000);
    var h = { apikey: C.supabaseKey, "Content-Type": "application/json" };
    if (o.token) h.Authorization = "Bearer " + o.token;
    if (o.headers) Object.keys(o.headers).forEach(function (k) { h[k] = o.headers[k]; });
    try {
      var r = await fetch(trim(C.supabaseUrl) + path, { method: o.method || "GET", headers: h, signal: ac.signal, body: o.body !== undefined ? JSON.stringify(o.body) : undefined });
      var d = {}; try { d = await r.json(); } catch (e) {}
      return { ok: r.ok, status: r.status, data: d, headers: r.headers };
    } catch (e) { return { ok: false, status: 0, data: {}, offline: true }; }
    finally { clearTimeout(timer); }
  }
  // Supabase Auth error -> our message key.
  function authErr(r) {
    if (r.cfg) return "err.config";
    if (r.offline) return "err.offline";
    var k = (r.data && (r.data.error_code || r.data.code || r.data.error)) || "";
    var map = {
      invalid_credentials: "err.invalid", invalid_grant: "err.invalid", email_not_confirmed: "err.unconfirmed",
      weak_password: "err.weak", same_password: "err.same", over_request_rate_limit: "err.rate",
      over_email_send_rate_limit: "err.rate", user_banned: "err.suspended", otp_expired: "err.linkExpired",
      flow_state_expired: "err.linkExpired", flow_state_not_found: "err.linkExpired", bad_code_verifier: "err.otherDevice",
      email_address_invalid: "err.email", validation_failed: "err.email", signup_disabled: "err.generic",
      user_already_exists: "err.exists", email_exists: "err.exists",
    };
    return map[k] || (r.status === 429 ? "err.rate" : "err.generic");
  }

  // ---------- PKCE ----------
  function b64u(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  async function pkce() {
    var v = b64u(crypto.getRandomValues(new Uint8Array(32)));
    var h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
    st.set(PK, v);
    return { code_challenge: b64u(h), code_challenge_method: "s256" };
  }

  // ---------- session ----------
  function read() { try { return JSON.parse(st.get(SK) || "null"); } catch (e) { return null; } }
  function save(d) {
    st.set(SK, JSON.stringify({
      access_token: d.access_token, refresh_token: d.refresh_token,
      expires_at: d.expires_at || Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
      user: { id: d.user && d.user.id, email: d.user && d.user.email },
    }));
  }
  var refreshing = null;
  async function session() {
    var s = read();
    if (!s || !s.access_token) return null;
    if (s.expires_at - 60 > Date.now() / 1000) return s;
    if (!refreshing) refreshing = (async function () {
      var r = await sb("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: s.refresh_token } });
      refreshing = null;
      if (r.ok && r.data.access_token) { save(r.data); return read(); }
      if (r.status >= 400 && r.status < 500) { st.del(SK); return null; }
      return s.expires_at > Date.now() / 1000 ? s : null;     // offline: keep the still-valid token
    })();
    return refreshing;
  }

  async function signIn(email, password) {
    var r = await sb("/auth/v1/token?grant_type=password", { method: "POST", body: { email: email, password: password } });
    if (r.ok && r.data.access_token) { save(r.data); return { ok: true }; }
    return { ok: false, err: authErr(r) };
  }
  // meta: name, locale, gender, age, whatsapp, team_code (user_metadata only; never a role)
  async function signUp(email, password, meta) {
    var p = await pkce();
    var r = await sb("/auth/v1/signup?redirect_to=" + encodeURIComponent(base() + "/signin.html?auth=confirm"), {
      method: "POST", body: Object.assign({ email: email, password: password, data: meta }, p),
    });
    if (!r.ok) return { ok: false, err: authErr(r) };
    if (r.data && r.data.access_token) { save(r.data); return { ok: true, signedIn: true }; }   // confirmation turned off
    return { ok: true, signedIn: false };
  }
  async function recover(email) {
    var p = await pkce();
    var r = await sb("/auth/v1/recover?redirect_to=" + encodeURIComponent(base() + "/reset-password.html?auth=recovery"), {
      method: "POST", body: Object.assign({ email: email }, p),
    });
    return r.ok ? { ok: true } : { ok: false, err: authErr(r) };
  }
  async function exchange(code) {
    var v = st.get(PK);
    if (!code) return { ok: false, err: "err.linkExpired" };
    if (!v) return { ok: false, err: "err.otherDevice" };
    var r = await sb("/auth/v1/token?grant_type=pkce", { method: "POST", body: { auth_code: code, code_verifier: v } });
    st.del(PK);
    if (r.ok && r.data.access_token) { save(r.data); return { ok: true }; }
    return { ok: false, err: authErr(r) };
  }
  async function updatePassword(password) {
    var s = await session();
    if (!s) return { ok: false, err: "err.session" };
    var r = await sb("/auth/v1/user", { method: "PUT", token: s.access_token, body: { password: password } });
    return r.ok ? { ok: true } : { ok: false, err: authErr(r) };
  }
  async function signOut() {
    var s = read();
    st.del(SK);
    try { sessionStorage.removeItem("qv.me"); } catch (e) {}
    if (s && s.access_token) await sb("/auth/v1/logout", { method: "POST", token: s.access_token });
  }

  // ---------- REST (RLS decides what comes back) ----------
  async function rest(path, o) {
    o = o || {};
    var s = await session();
    if (!s) { toSignIn(); return { ok: false, status: 401, data: {} }; }
    var h = {};
    if (o.prefer) h.Prefer = o.prefer;
    var r = await sb("/rest/v1/" + path, { method: o.method || "GET", token: s.access_token, body: o.body, headers: h });
    if (r.status === 401) { toSignIn(); }
    return r;
  }
  // count only (Prefer: count=exact, HEAD-like with limit 0)
  async function count(path) {
    var r = await rest(path + (path.indexOf("?") > -1 ? "&" : "?") + "limit=1", { prefer: "count=exact" });
    if (!r.ok || !r.headers) return null;
    var m = /\/(\d+)$/.exec(r.headers.get("content-range") || "");
    return m ? Number(m[1]) : null;
  }
  // public RPC with the publishable key only (used before sign-up)
  async function rpcPublic(name, args) {
    return sb("/rest/v1/rpc/" + name, { method: "POST", body: args || {} });
  }

  // ---------- Workspace API ----------
  async function api(path, o) {
    o = o || {};
    if (!C.apiBase) return { ok: false, status: 0, data: { code: "not_configured_front" } };
    var h = { "Content-Type": "application/json" };
    if (!o.public) {
      var s = await session();
      if (!s) { toSignIn(); return { ok: false, status: 401, data: { code: "session_expired" } }; }
      h.Authorization = "Bearer " + s.access_token;
    }
    var ac = new AbortController(), timer = setTimeout(function () { ac.abort(); }, 20000);
    try {
      var r = await fetch(trim(C.apiBase) + "/api/workspace" + path, { method: o.method || "GET", headers: h, signal: ac.signal, body: o.body !== undefined ? JSON.stringify(o.body) : undefined });
      var d = {}; try { d = await r.json(); } catch (e) {}
      if (r.status === 401 && !o.public) toSignIn();
      return { ok: r.ok, status: r.status, data: d };
    } catch (e) { return { ok: false, status: 0, data: { code: "offline" } }; }
    finally { clearTimeout(timer); }
  }

  // ---------- who am I ----------
  async function me(force) {
    if (!force) { try { var c = JSON.parse(sessionStorage.getItem("qv.me") || "null"); var s0 = read(); if (c && s0 && s0.user && c.id === s0.user.id) return c; } catch (e) {} }
    var s = await session();
    if (!s || !s.user || !UUID_RE.test(String(s.user.id || ""))) return null;
    var r = await rest("profiles?id=eq." + s.user.id + "&select=*");
    if (!r.ok) return { error: r.status || "offline" };
    var p = Array.isArray(r.data) ? r.data[0] : null;
    if (!p) return { suspended: true };              // RLS hides a suspended profile (me_role() is null)
    try { sessionStorage.setItem("qv.me", JSON.stringify(p)); } catch (e) {}
    return p;
  }
  function forgetMe() { try { sessionStorage.removeItem("qv.me"); } catch (e) {} }
  // A contributor's name goes into recording file names, so it is English letters only (spaces / hyphens inside).
  // Same rule as cleanEnglishName in the Studio API (studio/config/studioProfile.js): keep the two identical.
  function latinName(v) {
    return /^[A-Za-z](?:[A-Za-z]| (?=[A-Za-z])|-(?=[A-Za-z])){1,59}$/.test(String(v || "").replace(/\s+/g, " ").trim());
  }
  // A contributor needs an English name, gender and age for the Studio; everybody needs a name.
  function needsProfile(p) {
    if (!p) return false;
    if (!String(p.name || "").trim()) return true;
    return p.role === "contributor" && (!latinName(p.name) || !p.gender || p.age == null);
  }
  function here() { return location.pathname.split("/").pop() + location.search; }
  function toSignIn(why) {
    var params = { next: here() };
    if (why) params.why = why;
    go("signin.html", params);
  }

  // Page guard: signed in, active, profile complete, allowed role. Resolves to the profile or never (redirects).
  async function guard(roles) {
    var s = await session();
    if (!s) { toSignIn(); return new Promise(function () {}); }
    var p = await me();
    if (!p || p.error) { var e = new Error("load"); e.offline = true; throw e; }
    if (p.suspended) { await signOut(); go("signin.html", { why: "suspended" }); return new Promise(function () {}); }
    if (needsProfile(p) && !/complete-profile\.html$/.test(location.pathname)) { go("complete-profile.html", { next: here() }); return new Promise(function () {}); }
    if (roles && roles.indexOf(p.role) < 0) { go("index.html"); return new Promise(function () {}); }
    return p;
  }

  window.QV = {
    C: C, st: st, EMAIL_RE: EMAIL_RE, UUID_RE: UUID_RE, base: base, url: url, go: go, safeNext: safeNext, configured: configured,
    session: session, peek: read, signIn: signIn, signUp: signUp, recover: recover, exchange: exchange,
    updatePassword: updatePassword, signOut: signOut, rest: rest, count: count, rpcPublic: rpcPublic, api: api,
    me: me, forgetMe: forgetMe, latinName: latinName, needsProfile: needsProfile, guard: guard, toSignIn: toSignIn,
  };
})();
