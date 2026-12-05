# OCR2Excel

**Image & PDF → Excel, right in your browser.** Upload a photo, screenshot or PDF of a table, bill, list or report — OCR2Excel reads the text, rebuilds it as an editable table, and lets you download a real Excel (`.xlsx`) or CSV file.

🔗 **Live site:** https://manojstars.github.io/ocr-to-excel/

## Features

- 📤 Drag & drop or browse — PNG, JPG, WebP images and PDFs
- 📄 Multi-page PDFs — every page is rendered and OCR'd in order
- 🗂️ Multiple files in one go — each file's rows land in one sheet
- 🌐 OCR languages: English, हिन्दी (Hindi), or English + Hindi
- ✏️ Editable preview grid — click any cell to fix it, add/remove rows and columns before exporting
- ⬇️ Download as a genuine `.xlsx` (SheetJS) or `.csv`, or copy the table to the clipboard
- 🧪 Built-in "Try sample" so you can test the whole flow without a file
- 📊 Live OCR progress bar, per page

## How it works

Everything runs **100% client-side** — there is no server and no API key:

1. **Tesseract.js** performs OCR directly in the browser (WebAssembly).
2. For PDFs, **pdf.js** renders each page to a canvas, which is then OCR'd page by page.
3. The raw OCR text is parsed into rows and cells (splitting on repeated spaces, tabs, `|` separators, and Markdown-style tables).
4. **SheetJS (xlsx)** generates the downloadable Excel file from the edited grid.

## Privacy

🔒 **Your files never leave your device.** All processing happens locally in your browser — nothing is uploaded to any server, nothing is stored, and no account is needed. Close the tab and the data is gone.

## Run locally

No build step. Any static file server works:

```bash
cd ocr-to-excel
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` in a browser (a local server is recommended so the OCR/PDF workers load reliably).

## Tech stack

| Piece | Library | Version |
|---|---|---|
| OCR | [Tesseract.js](https://cdn.jsdelivr.net/npm/tesseract.js@5.0.5/dist/tesseract.min.js) | 5.0.5 |
| PDF rendering | [pdf.js](https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js) | 3.11.174 |
| Excel export | [SheetJS](https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js) | 0.18.5 |
| UI | Vanilla HTML / CSS / JS | — |

All libraries are loaded from public CDNs (jsDelivr / cdnjs) with pinned versions — this repo contains only `index.html`, `style.css` and `app.js`.

## Project structure

```
ocr-to-excel/
├── index.html   # page markup + CDN scripts
├── style.css    # styling
├── app.js       # OCR flow, table parsing, grid editing, export
├── README.md
├── LICENSE
└── .gitignore
```

## Licence

MIT — see [LICENSE](LICENSE). © 2026 Manoj Ramamurthy (Manojstars).
