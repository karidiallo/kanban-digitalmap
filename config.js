/* ============================================================
   KONFIGURACJA DASHBOARDU
   Edytuj TYLKO ten plik. Nie ruszaj app.js.
   ============================================================ */
window.DASHBOARD_CONFIG = {

  /* ---- SUPABASE (opcjonalne) ----
     Zostaw puste => dane zapisują się lokalnie w przeglądarce (localStorage).
     Wklej dane z Supabase => dane zapisują się w chmurze i są wspólne
     dla wszystkich, którzy wchodzą na stronę.

     Gdzie to znaleźć: Supabase → Project Settings → API
       - Project URL           -> SUPABASE_URL
       - Project API keys: anon -> SUPABASE_ANON_KEY
     Instrukcja krok po kroku: patrz AUTOMATION.md
  */
  SUPABASE_URL: '',
  SUPABASE_ANON_KEY: '',

  /* Nazwa "pokoju" danych w tabeli. Jeśli chcesz mieć kilka niezależnych
     dashboardów na tej samej bazie, zmień na np. 'zespol-a', 'test' itd. */
  WORKSPACE_ID: 'main',
};
