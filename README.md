# OCR PRO

**Image & PDF → the format you choose.** Upload a photo, screenshot or PDF of a table, bill, list or report — OCR PRO reads it with **Gemini AI** (Pro engine) or on-device OCR (Offline), rebuilds it as an editable table, and lets you download it in any of **9 formats**: Excel, CSV, JSON, Markdown, HTML and more.

🔗 **Live site:** https://manojstars.github.io/ocr-pro/ — *on the public site only Offline mode works today (no public backend yet); Pro mode needs the OCR PRO server, see "Run the full product locally".*
📦 **Repo:** https://github.com/Manojstars/ocr-pro
🎨 **Design brief:** [DESIGN-BRIEF.md](DESIGN-BRIEF.md)

## Two engines

| | **Pro engine (Gemini AI)** — default | **Offline (Tesseract)** |
|---|---|---|
| How | File → our Parse Replica server → Google Gemini vision | Tesseract.js, 100% in your browser |
| Accuracy | Far better on boxed/gridline tables, bills, Hindi (measured: the boxed GST-invoice class that scored 12% under Tesseract reads with amounts exact under Gemini — see the test reports in the local project) | Poor on boxed tables (16.5% in the 200-doc test), good on borderless text (97.3%) |
| Privacy | Document **leaves your device** — sent to our server and the Gemini API | **Nothing leaves your device** |
| Needs | The OCR PRO server running (locally or on the VPS) | Nothing — works on github.io as-is |

## Features

- 📤 Drag & drop or browse — PNG, JPG, WebP images and PDFs
- 📄 Multi-page PDFs — in Pro mode the server splits pages; Offline renders them in-browser
- 🗂️ Multiple files in one go — each file's rows land in one sheet
- 🌐 OCR languages: English, हिन्दी (Hindi), or English + Hindi
- ✏️ Editable preview grid — click any cell to fix it, add/remove rows and columns before exporting
- 🎛️ **Format chooser** — pick your download format first, then one Download button gives you exactly that file
- 📋 Copy the table to the clipboard (TSV — pastes straight into Excel/Sheets)
- 🧪 Built-in "Try sample" so you can test the whole flow without a file
- Designed failure states — if Pro mode has no server behind the page, it says so and offers a one-click switch to Offline, never a hung spinner

## Export formats

| Format | Extension | Best for |
|---|---|---|
| Excel | `.xlsx` | Everyday use — opens in Excel, Google Sheets, LibreOffice. **Default.** |
| Excel 97-2003 | `.xls` | Very old Excel versions or legacy software that rejects `.xlsx` |
| OpenDocument | `.ods` | LibreOffice / OpenOffice native spreadsheet format |
| CSV | `.csv` | Importing into databases, apps and other tools — plain, universal |
| TSV | `.tsv` | Like CSV but tab-separated — safer when your data contains commas |
| JSON | `.json` | Developers — array of objects keyed by the header row, ready for code/APIs |
| Markdown | `.md` | Notes, docs, GitHub READMEs, Notion/Obsidian — a table you can paste anywhere |
| HTML table | `.html` | Dropping the table straight into a web page or email |
| Plain text | `.txt` | A simple aligned text table — readable anywhere, no software needed |

All formats are generated from the **same edited grid** — what you see (and fix) in the preview is exactly what downloads, in whichever format you picked.

## Architecture

```
Browser (this repo: index.html, style.css, app.js)
  ├─ Pro mode ──POST /api/ocr/table──► Parse Replica server (FastAPI, port 8877)
  │                                     └─► Google Gemini vision (key stays server-side)
  └─ Offline mode ──► Tesseract.js + pdf.js entirely in the browser
Both modes ──► editable grid ──► SheetJS / built-in serialisers ──► 9 formats
```

The backend is **Parse Replica** (`~/workspace/parse-replica/` locally — a Sarvam Parse-style service). It also serves this frontend itself at `/app`, so the full product runs same-origin with zero configuration.

## Run the full product locally (Pro + Offline)

```bash
cd ~/workspace/parse-replica
./run.sh
# open http://127.0.0.1:8877/app/   ← OCR PRO with the Pro engine live
```

Frontend-only (Offline mode only), any static server works:

```bash
python3 -m http.server 8000   # then open http://localhost:8000
```

## Going public (when the VPS lands)

1. Run Parse Replica on the VPS (it serves the frontend at `/app` itself).
2. Point the domain at it — done: Pro mode works same-origin, no code change.
   (If the static page must stay on github.io instead, set `CONFIG.API_BASE`
   at the top of `app.js` to the server's origin and enable CORS server-side.)
3. Until then, the github.io page honestly shows Pro mode's "needs the
   server" state and offers Offline mode.

## Privacy

- **Pro mode:** your document is sent to the OCR PRO server and read by
  Google's Gemini API. On the current free AI Studio tier, Google may use
  submitted content to improve its products — prefer sample/redacted
  documents until a paid key is in place.
- **Offline mode:** your files never leave your device; nothing is uploaded
  or stored, and no account is needed.

## Tech stack

| Piece | Library / service |
|---|---|
| Pro OCR | Parse Replica → Gemini vision (`gemini-3.5-flash-lite`) |
| Offline OCR | Tesseract.js 5.0.5 (CDN) |
| PDF rendering (Offline) | pdf.js 3.11.174 (CDN) |
| Spreadsheet export | SheetJS 0.18.5 (CDN) |
| UI | Vanilla HTML / CSS / JS |

## Project structure

```
ocr-pro/
├── index.html       # page markup + CDN scripts
├── style.css        # styling
├── app.js           # engine selection, OCR flows, table parsing, grid, export
├── DESIGN-BRIEF.md  # design brief for the Gemini rebuild
├── README.md
├── LICENSE
└── .gitignore
```

## Licence

MIT — see [LICENSE](LICENSE). © 2026 Manoj Ramamurthy (Manojstars).
