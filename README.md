# DigitalMap · Centrum Dowodzenia

Lekki dashboard PM (Kanban). Przepływ: **BACKLOG → READY → IN PROGRESS → BLOCKED → DONE**.

## Struktura plików
```
index.html    → szkielet strony (linkuje resztę)
styles.css    → cały wygląd (branding, layout)
config.js     → ustawienia: klucze Supabase, workspace  ← TU wklejasz klucze
app.js        → cała logika (render, drag&drop, zapis)
CNAME         → custom domena dla GitHub Pages
README.md     → ten plik
AUTOMATION.md → Supabase + n8n + Discord (automatyzacja)
```
Poprawiając cokolwiek: **wygląd → styles.css**, **dane/ustawienia → config.js**, **działanie → app.js**.

## Zakładki
- 🏠 **Home** — KPI (edytowalne inline), This Week Focus, General Tasks (administracja), Blockers
- 🚀 Sales · 📣 Marketing · ⚙️ Operations — tablice Kanban (drag & drop)
- 👥 **Klienci** — karta na klienta (klik → własny Kanban klienta)
- 🤖 **Agents** — najnowszy task każdej osoby u góry + wspólny Kanban zespołu

## Zapis danych
Domyślnie **localStorage** (w tej przeglądarce). Badge w prawym górnym rogu: `● Lokalnie`.
Po wpięciu Supabase (patrz `AUTOMATION.md`) badge zmienia się na `☁ Chmura` i dane są wspólne.
Zawsze masz też **Eksport/Import JSON** jako backup.

## Wdrożenie na GitHub Pages
1. Wrzuć wszystkie pliki do repo (wszystkie w katalogu głównym repo).
2. **Settings → Pages** → Source: `Deploy from a branch` → `main` / `/root`.
3. Strona żyje pod `https://TWOJA-NAZWA.github.io/REPO/`.

## Custom domena
1. W `CNAME` wpisz swoją domenę (bez `https://`).
2. DNS u dostawcy:
   - subdomena (np. `dashboard.`) → **CNAME** → `TWOJA-NAZWA.github.io`
   - domena główna → 4 rekordy **A**: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
3. **Settings → Pages → Custom domain** → wpisz domenę → **Enforce HTTPS**.
