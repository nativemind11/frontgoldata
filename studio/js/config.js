// ============================================================================
// The backend address is written in ONE place: ../workspace/js/config.js (apiBase), next to the Supabase values.
// Every Studio page loads that file just before this one. Nothing to edit here.
// ============================================================================
window.STUDIO_CONFIG = {
  apiBase: String((window.QV_CONFIG && window.QV_CONFIG.apiBase) || "").replace(/\/+$/, ""),
};
