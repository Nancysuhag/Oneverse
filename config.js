/* ONEVERSE — site configuration
   ------------------------------------------------------------
   DEMO MODE (default): leave SUPABASE_URL and SUPABASE_ANON_KEY empty.
   Everything works, but data is saved only in the browser you use.

   LIVE MODE: create a free Supabase project, run supabase/schema.sql,
   then paste the Project URL and the "anon / publishable" key below.
   (Settings → API in the Supabase dashboard.) The anon key is safe to
   publish — the database rules in schema.sql protect private data.
   NEVER paste the "service_role" key here.
*/
window.AIO_CONFIG = {
  SITE_NAME: "ONEVERSE",
  SITE_URL: "https://www.allinone.com",
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  // Optional server endpoint for AI answers in search: POST {query} → {answer}
  AI_SEARCH_ENDPOINT: ""
};
