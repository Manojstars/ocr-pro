# OCR PRO — Design Brief (Gemini engine rebuild, 2026-12-06)

Written per Manu's Design/Build Master Prompt before code. This is an
**engine swap + engine UI**, not a visual redesign — the existing page,
grid and 9-format export stay exactly as they are.

## 1. Design brief
- **Product in one sentence:** OCR PRO turns a photo/PDF of an Indian bill,
  invoice or statement into an editable table downloadable in 9 formats —
  now read by a Gemini vision engine (Pro) instead of only in-browser OCR.
- **Single primary action:** drop a file. Everything else (engine, language,
  format) is a quiet secondary control set before/after that action.
- **Emotional tone:** precise, confident, honest — a tool that tells you
  which engine read your document and what that means for privacy.
- **Palette direction (this build):** keep the shipped OCR PRO palette —
  deep navy + gold on white cards (dark chrome, light work surface). It was
  derived for this product (documents, trust, "pro" feel) and the engine
  swap gives no page a distinct job that earns a variant. New UI (engine
  selector, server-error state) uses the same tokens: navy `--navy2`
  surfaces, gold focus/action, `--danger` only for the error banner's
  border/text accents on a light red-tinted surface.
- **References for craft:** Google Drive's upload flow (one drop zone, clear
  per-file status), Linear (quiet secondary controls, status text that says
  what is happening), Apple HIG alerts (error states that say what happened
  + the one action to take next).
- **Must NOT look like:** a SaaS landing page, a settings maze, or a page
  that hides which engine/privacy mode is active.
- **Audience/device:** Indian users, mid-range Android + desktop Chrome;
  the page must stay usable at 390px (controls wrap) and 1280px.

## 2. Visual system (delta only)
Existing tokens, type (system stack), 4px-based spacing, soft radii (8–14px)
and shadows are unchanged. New elements reuse `.controls` label/select
styling and `.btn` — zero new visual language. No emoji as icons in NEW UI:
the engine selector is a labelled `<select>`; the error state is a bordered
banner with text + a real button (pre-existing emoji glyphs elsewhere on the
page are untouched, out of scope).

## 3. States for the new engine UI
- **Empty/idle:** engine selector visible, Pro preselected, helper line
  states the privacy difference in one sentence.
- **Loading (Pro):** progress bar + named step text ("Sending to the Pro
  engine…", "Gemini AI is reading… ~5s per page"), not a bare spinner.
- **Success:** grid fills as before; status line names the engine + seconds
  ("Read by Gemini AI in 6.2s — 12 rows").
- **Error — server unreachable / page hosted without a backend (github.io):**
  designed banner: what happened ("Pro engine needs the OCR PRO server"),
  why, and one clear action — a "Switch to Offline mode" button. Never a
  silent failure or hung spinner.
- **Error — server returned failure/rate-limit:** status line carries the
  server's message and suggests Offline mode or retry.
- **Edge:** multi-file Pro runs sequentially and appends rows; a file with
  no detectable table reports "no table found" instead of an empty grid.

## 4–7. Interaction, hierarchy, depth, copy
- One primary action stays the drop zone; engine choice persists for the
  session in-memory only (no storage of documents anywhere client-side).
- Failure paths implemented: backend down, backend error JSON, timeout
  (AbortController), no-table result, mixed multi-file partial failure
  (successful files still land in the grid, failed ones are named).
- Copy: short, active. "Read by Gemini AI", "Switch to Offline mode",
  "Pro engine needs the OCR PRO server — this page is hosted without one."

## 8. Least-sure decisions (self-review, to report with delivery)
1. Pro as the *default* engine even though the public github.io page has no
   backend yet — chosen because Manu ordered the Gemini rebuild, and the
   designed error state + one-click Offline switch is the honest bridge
   until the VPS lands. Alternative was defaulting to Offline publicly.
2. Merging multi-table pages to the single largest table (with the full
   Markdown kept in the raw view) — right for invoices/statements, but a
   page with two equal real tables loses the second from the grid.
3. No live per-page progress in Pro mode (the backend endpoint is a single
   synchronous call) — the loading state names the expected pace instead.
   A polling/streaming progress upgrade is the first improvement for
   another pass.
