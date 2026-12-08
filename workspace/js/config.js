/* Questverse Workspace — the ONLY place for addresses and public keys.
   Fill these after deploying (see the Arabic note / DEPLOY-AR.md in item 6). Public values only:
   NEVER put the Supabase service_role / secret key here. */
window.QV_CONFIG = {
  // Supabase project URL, e.g. "https://abcdefgh.supabase.co"
  supabaseUrl: "https://hyziecjwfnwfepuwabus.supabase.co",
  // Supabase publishable (anon) key. Safe in the browser: every table is protected by RLS.
  supabaseKey: "sb_publishable_hOWn5yubd1hG1URJFoE5Qw_Nv9TNwiM",
  // Backend origin that serves /api/workspace/* and /api/studio/* (the Vercel project), no trailing slash.
  apiBase: "https://backgoldata.vercel.app",
  // Public address of this Workspace folder, no trailing slash (e.g. "https://work.example.com/workspace").
  // Empty = worked out from the current page. Must match WORKSPACE_URL on the backend and the Supabase Redirect URLs.
  workspaceUrl: "https://nativemind11.github.io/questverse-frontend/workspace",
  // Shows the Studio card on the home page. The Studio reads this same sign-in.
  studioReady: true,
  // Where the Studio lives, relative to this folder.
  studioPath: "../studio/",
};
