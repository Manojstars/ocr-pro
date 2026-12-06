'use strict';
/* OCR PRO — client-side OCR -> editable table -> user's choice of
   9 export formats (xlsx, xls, ods, csv, tsv, json, md, html, txt).
   Pure parsing/serialising helpers are exported for Node testing at the bottom. */

/* ---------- Table parsing: OCR text -> rows of cells ---------- */
function parseTextToRows(text) {
  if (!text) return [];
  const lines = String(text).split(/\r?\n/).map(l => l.replace(/\s+$/,'')).filter(l => l.trim() !== '');
  let rows = lines.map(splitLine);
  // Drop markdown separator rows like |---|---|
  rows = rows.filter(r => !r.every(c => /^:?-{2,}:?$/.test(c.trim()) || c.trim() === ''));
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  return rows.map(r => { while (r.length < width) r.push(''); return r; });
}

function splitLine(line) {
  let s = line.trim();
  // Markdown / pipe tables
  if (s.includes('|')) {
    if (s.startsWith('|')) s = s.slice(1);
    if (s.endsWith('|')) s = s.slice(0, -1);
    return s.split('|').map(c => c.trim());
  }
  if (s.includes('\t')) return s.split('\t').map(c => c.trim());
  // Columns separated by 2+ spaces
  if (/\S {2,}\S/.test(s)) return s.split(/ {2,}/).map(c => c.trim());
  return [s];
}

function rowsToCsv(rows) {
  return rows.map(r => r.map(csvCell).join(',')).join('\r\n');
}
function csvCell(v) {
  v = String(v == null ? '' : v);
  return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
}

/* ---------- Serialisers: rows -> each export format ----------
   Every format is generated from the SAME rows array (the current
   editable grid, including user edits). Workbook formats (xlsx/xls/ods)
   go through SheetJS in the browser code below; these string
   serialisers cover csv/tsv/json/md/html/txt. */
function cellStr(v) { return String(v == null ? '' : v); }

function rowsToTsv(rows) {
  return rows.map(r => r.map(c => cellStr(c).replace(/[\t\r\n]+/g, ' ')).join('\t')).join('\r\n');
}

/* JSON: array of objects, keys taken from the header (first) row.
   Empty/duplicate headers fall back to "Column N" / "Column N (2)". */
function rowsToJson(rows) {
  if (!rows.length) return '[]';
  const seen = {};
  const headers = rows[0].map((h, i) => {
    let key = cellStr(h).trim() || ('Column ' + (i + 1));
    if (seen[key]) { seen[key]++; key = key + ' (' + seen[key] + ')'; }
    else seen[key] = 1;
    return key;
  });
  const out = rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = cellStr(r[i]); });
    return obj;
  });
  return JSON.stringify(out, null, 2);
}

function mdCell(v) {
  return cellStr(v).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}
function rowsToMarkdown(rows) {
  if (!rows.length) return '';
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const norm = rows.map(r => { const c = r.slice(); while (c.length < width) c.push(''); return c; });
  const lines = [];
  lines.push('| ' + norm[0].map(mdCell).join(' | ') + ' |');
  lines.push('| ' + Array(width).fill('---').join(' | ') + ' |');
  norm.slice(1).forEach(r => lines.push('| ' + r.map(mdCell).join(' | ') + ' |'));
  return lines.join('\n');
}

function htmlEscape(v) {
  return cellStr(v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function rowsToHtml(rows) {
  const body = rows.map((r, i) => {
    const tag = i === 0 ? 'th' : 'td';
    return '    <tr>' + r.map(c => '<' + tag + '>' + htmlEscape(c) + '</' + tag + '>').join('') + '</tr>';
  }).join('\n');
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n' +
    '<title>OCR PRO — Extracted Table</title>\n</head>\n<body>\n<table border="1">\n' +
    body + '\n</table>\n</body>\n</html>';
}

/* TXT: plain-text table, columns space-aligned to the widest cell. */
function rowsToTxt(rows) {
  if (!rows.length) return '';
  const width = rows.reduce((m, r) => Math.max(m, r.length), 0);
  const widths = [];
  for (let c = 0; c < width; c++) {
    widths[c] = rows.reduce((m, r) => Math.max(m, cellStr(r[c]).length), 0);
  }
  return rows.map(r => {
    const cells = [];
    for (let c = 0; c < width; c++) cells.push(cellStr(r[c]).padEnd(widths[c]));
    return cells.join('   ').replace(/\s+$/, '');
  }).join('\n');
}

/* Format registry: key -> label, file extension, MIME type.
   Workbook formats are written by SheetJS (bookType = ext). */
const FORMATS = {
  xlsx: { label: 'Excel (.xlsx)',        ext: 'xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', workbook: true },
  xls:  { label: 'Excel 97-2003 (.xls)', ext: 'xls',  mime: 'application/vnd.ms-excel', workbook: true },
  ods:  { label: 'OpenDocument (.ods)',  ext: 'ods',  mime: 'application/vnd.oasis.opendocument.spreadsheet', workbook: true },
  csv:  { label: 'CSV (.csv)',           ext: 'csv',  mime: 'text/csv' },
  tsv:  { label: 'TSV (.tsv)',           ext: 'tsv',  mime: 'text/tab-separated-values' },
  json: { label: 'JSON (.json)',         ext: 'json', mime: 'application/json' },
  md:   { label: 'Markdown (.md)',       ext: 'md',   mime: 'text/markdown' },
  html: { label: 'HTML table (.html)',   ext: 'html', mime: 'text/html' },
  txt:  { label: 'Plain text (.txt)',    ext: 'txt',  mime: 'text/plain' }
};

function rowsToFormat(rows, format) {
  switch (format) {
    case 'csv':  return rowsToCsv(rows);
    case 'tsv':  return rowsToTsv(rows);
    case 'json': return rowsToJson(rows);
    case 'md':   return rowsToMarkdown(rows);
    case 'html': return rowsToHtml(rows);
    case 'txt':  return rowsToTxt(rows);
    default:     return rowsToCsv(rows);
  }
}

/* ---------- Browser app ---------- */
if (typeof document !== 'undefined') {
  /* CONFIG: base URL of the Parse Replica backend that powers Pro mode.
     '' = same origin (the backend serves this page itself at /app).
     When OCR PRO is hosted on the VPS, set this to that origin, e.g.
     'https://ocrpro.example.in'. On github.io there is no backend, so
     Pro mode shows its designed error state and offers Offline mode. */
  const CONFIG = { API_BASE: '' };
  const PRO_TIMEOUT_MS = 10 * 60 * 1000;

  const $ = id => document.getElementById(id);
  const state = { rows: [], raw: '' };
  let worker = null;

  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';

  function setStatus(msg) { $('status').textContent = msg || ''; }
  function setProgress(pct, label) {
    $('progressWrap').classList.remove('hidden');
    $('progressFill').style.width = Math.round(pct) + '%';
    $('progressPct').textContent = Math.round(pct) + '%';
    if (label) $('progressText').textContent = label;
  }
  function hideProgress() { $('progressWrap').classList.add('hidden'); }

  async function getWorker(lang) {
    if (worker) { await worker.terminate(); worker = null; }
    worker = await Tesseract.createWorker(lang, 1, {
      logger: m => {
        if (m.status === 'recognizing text') setProgress(m.progress * 100, 'Reading text…');
      }
    });
    return worker;
  }

  async function ocrCanvas(canvas, lang) {
    const w = await getWorker(lang);
    const { data } = await w.recognize(canvas);
    return data.text || '';
  }

  async function ocrImageFile(file, lang) {
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const canvas = document.createElement('canvas');
      const scale = Math.min(2, 2200 / Math.max(img.naturalWidth, 1));
      canvas.width = Math.round(img.naturalWidth * Math.max(scale, 1));
      canvas.height = Math.round(img.naturalHeight * Math.max(scale, 1));
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      showPreview(canvas);
      return await ocrCanvas(canvas, lang);
    } finally { URL.revokeObjectURL(url); }
  }

  function loadImage(url) {
    return new Promise((res, rej) => {
      const img = new Image();
      img.onload = () => res(img);
      img.onerror = rej;
      img.src = url;
    });
  }

  async function ocrPdfFile(file, lang) {
    const buf = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
    const texts = [];
    for (let p = 1; p <= pdf.numPages; p++) {
      setStatus('PDF page ' + p + ' of ' + pdf.numPages + '…');
      const page = await pdf.getPage(p);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width; canvas.height = viewport.height;
      await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
      if (p === 1) showPreview(canvas);
      texts.push(await ocrCanvas(canvas, lang));
      setProgress((p / pdf.numPages) * 100, 'Page ' + p + ' of ' + pdf.numPages + ' done');
    }
    return texts.join('\n');
  }

  function showPreview(canvas) {
    const wrap = $('preview');
    wrap.innerHTML = '';
    const img = new Image();
    img.src = canvas.toDataURL('image/png');
    img.alt = 'Uploaded document preview';
    wrap.appendChild(img);
  }

  /* ---------- Pro engine (Gemini AI via the Parse Replica backend) ---------- */
  function showEngineError() { $('engineError').classList.remove('hidden'); }
  function hideEngineError() { $('engineError').classList.add('hidden'); }

  function showImagePreview(file) {
    const wrap = $('preview');
    wrap.innerHTML = '';
    const img = new Image();
    img.src = URL.createObjectURL(file);
    img.alt = 'Uploaded document preview';
    img.onload = () => setTimeout(() => URL.revokeObjectURL(img.src), 4000);
    wrap.appendChild(img);
  }

  async function ocrFilePro(file, lang) {
    if (!/\.pdf$/i.test(file.name) && file.type.startsWith('image/')) showImagePreview(file);
    const form = new FormData();
    form.append('file', file);
    form.append('language', lang);
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), PRO_TIMEOUT_MS);
    let res;
    try {
      res = await fetch(CONFIG.API_BASE + '/api/ocr/table', {
        method: 'POST', body: form, signal: ctrl.signal
      });
    } catch (e) {
      // Network failure / no backend behind this page (e.g. github.io).
      const err = new Error('backend-unreachable');
      err.unreachable = true;
      throw err;
    } finally { clearTimeout(timer); }
    let body = null;
    try { body = await res.json(); } catch (e) { /* non-JSON error page */ }
    if (!res.ok) {
      const err = new Error((body && (body.detail || body.error)) || ('server returned ' + res.status));
      err.serverError = true;
      throw err;
    }
    return body;
  }

  async function handleFilesPro(files) {
    const lang = $('langSelect').value;
    hideEngineError();
    const allRows = [];
    const allRaw = [];
    const failures = [];
    let seconds = 0;
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      setProgress(5, 'Sending ' + f.name + ' to the Pro engine (' + (i + 1) + '/' + files.length + ')…');
      setStatus('Gemini AI is reading ' + f.name + ' — about 5 seconds per page…');
      try {
        const out = await ocrFilePro(f, lang);
        seconds += out.seconds || 0;
        if (out.markdown) allRaw.push(out.markdown);
        if (out.rows && out.rows.length) {
          let rows = out.rows;
          // Multi-file: drop a repeated header row identical to the first file's.
          if (allRows.length && rows.length > 1 &&
              JSON.stringify(rows[0]) === JSON.stringify(allRows[0])) rows = rows.slice(1);
          rows.forEach(r => allRows.push(r));
          if (out.table_note) setStatus(out.table_note);
        } else {
          failures.push(f.name + ' (no table found)');
        }
      } catch (e) {
        if (e.unreachable) {
          hideProgress();
          showEngineError();
          setStatus('Pro engine is not reachable from this page. Switch to Offline mode, or open OCR PRO from its server.');
          return;
        }
        failures.push(f.name + ' (' + (e.message || 'failed') + ')');
      }
    }
    hideProgress();
    if (!allRows.length) {
      setStatus(failures.length
        ? 'Pro engine could not extract a table: ' + failures.join('; ') + '. Try Offline mode or a clearer file.'
        : 'No table could be read from that file. Try a sharper, upright photo.');
      return;
    }
    state.raw = allRaw.join('\n\n');
    state.rows = allRows;
    renderResult();
    setStatus('Read by Gemini AI in ' + seconds.toFixed(1) + 's — ' + allRows.length + ' rows extracted. Edit any cell, then download.' +
      (failures.length ? ' Could not read: ' + failures.join('; ') + '.' : ''));
  }

  async function handleFiles(files) {
    if (!files.length) return;
    if ($('engineSelect').value === 'pro') return handleFilesPro(files);
    const lang = $('langSelect').value;
    setProgress(0, 'Starting OCR…');
    const allText = [];
    try {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        setStatus('Processing ' + f.name + ' (' + (i + 1) + '/' + files.length + ')…');
        const text = (f.type === 'application/pdf' || /\.pdf$/i.test(f.name))
          ? await ocrPdfFile(f, lang)
          : await ocrImageFile(f, lang);
        if (text.trim()) allText.push(text);
      }
    } catch (e) {
      console.error(e);
      setStatus('OCR hit a problem: ' + (e.message || e) + ' — try a clearer image.');
      hideProgress();
      return;
    }
    hideProgress();
    if (!allText.length) {
      setStatus('No text could be read from that file. Try a sharper, upright photo.');
      return;
    }
    state.raw = allText.join('\n');
    state.rows = parseTextToRows(state.raw);
    renderResult();
    setStatus('Done — ' + state.rows.length + ' rows extracted. Edit any cell, then download.');
  }

  function renderResult() {
    $('rawText').value = state.raw;
    const grid = $('grid');
    grid.innerHTML = '';
    state.rows.forEach(r => {
      const tr = document.createElement('tr');
      r.forEach(c => {
        const td = document.createElement('td');
        td.contentEditable = 'true';
        td.textContent = c;
        tr.appendChild(td);
      });
      grid.appendChild(tr);
    });
    $('resultCard').classList.remove('hidden');
  }

  function readGrid() {
    const rows = [];
    $('grid').querySelectorAll('tr').forEach(tr => {
      const cells = [];
      tr.querySelectorAll('td').forEach(td => cells.push(td.textContent.trim()));
      rows.push(cells);
    });
    return rows;
  }

  /* Sample: draw a clean table on canvas and OCR it for real. */
  const SAMPLE_ROWS = [
    ['Item', 'Qty', 'Price'],
    ['Notebook', '12', '480'],
    ['Pen', '30', '300'],
    ['School Bag', '5', '2450'],
    ['Total', '', '3230']
  ];
  async function runSample() {
    const canvas = document.createElement('canvas');
    canvas.width = 760; canvas.height = 60 + SAMPLE_ROWS.length * 52;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = '26px Arial'; ctx.fillStyle = '#000';
    const colX = [40, 360, 540];
    SAMPLE_ROWS.forEach((r, i) => {
      const y = 70 + i * 52;
      r.forEach((c, j) => ctx.fillText(c, colX[j], y));
      ctx.strokeStyle = '#999';
      ctx.beginPath(); ctx.moveTo(30, y + 14); ctx.lineTo(730, y + 14); ctx.stroke();
    });
    showPreview(canvas);
    setProgress(0, 'Reading sample…');
    try {
      const text = await ocrCanvas(canvas, 'eng');
      state.raw = text.trim() ? text : SAMPLE_ROWS.map(r => r.join('   ')).join('\n');
    } catch (e) {
      state.raw = SAMPLE_ROWS.map(r => r.join('   ')).join('\n');
    }
    hideProgress();
    state.rows = parseTextToRows(state.raw);
    renderResult();
    setStatus('Sample done — ' + state.rows.length + ' rows. Now pick a format and download.');
  }

  function download(name, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  /* Events */
  const dz = $('dropzone'), fi = $('fileInput');
  dz.addEventListener('click', e => { if (e.target.tagName !== 'LABEL') fi.click(); });
  dz.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') fi.click(); });
  fi.addEventListener('change', () => { handleFiles([...fi.files]); fi.value = ''; });
  ['dragover', 'dragenter'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
  dz.addEventListener('drop', e => handleFiles([...e.dataTransfer.files]));

  $('switchOfflineBtn').addEventListener('click', () => {
    $('engineSelect').value = 'offline';
    hideEngineError();
    setStatus('Offline mode on — files stay on this device. Drop your file again to read it.');
  });
  $('engineSelect').addEventListener('change', hideEngineError);

  $('sampleBtn').addEventListener('click', runSample);
  $('clearBtn').addEventListener('click', () => {
    state.rows = []; state.raw = '';
    $('grid').innerHTML = ''; $('rawText').value = ''; $('preview').innerHTML = '';
    $('resultCard').classList.add('hidden');
    setStatus('Cleared. Upload a file or try the sample.');
  });
  $('addRowBtn').addEventListener('click', () => {
    const rows = readGrid(); const w = rows.length ? rows[0].length : 3;
    rows.push(Array(w).fill('')); state.rows = rows; renderResult();
  });
  $('addColBtn').addEventListener('click', () => {
    const rows = readGrid(); rows.forEach(r => r.push('')); state.rows = rows; renderResult();
  });
  $('delRowBtn').addEventListener('click', () => {
    const rows = readGrid(); rows.pop(); state.rows = rows; renderResult();
  });
  $('reparseBtn').addEventListener('click', () => {
    $('rawText').removeAttribute('readonly');
    state.raw = $('rawText').value;
    state.rows = parseTextToRows(state.raw);
    renderResult();
  });
  $('rawText').addEventListener('dblclick', () => $('rawText').removeAttribute('readonly'));
  function updateDownloadLabel() {
    const f = FORMATS[$('formatSelect').value] || FORMATS.xlsx;
    $('downloadBtn').textContent = '⬇ Download .' + f.ext;
  }
  $('formatSelect').addEventListener('change', updateDownloadLabel);
  updateDownloadLabel();
  $('downloadBtn').addEventListener('click', () => {
    const rows = readGrid();
    if (!rows.length) { setStatus('Nothing to download yet — extract a table first.'); return; }
    const key = $('formatSelect').value;
    const f = FORMATS[key] || FORMATS.xlsx;
    const base = 'ocr-pro';
    if (f.workbook) {
      // SheetJS writes xlsx / xls / ods natively; bookType follows the extension.
      const ws = XLSX.utils.aoa_to_sheet(rows);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'OCR Result');
      XLSX.writeFile(wb, base + '.' + f.ext);
    } else {
      download(base + '.' + f.ext,
        new Blob([rowsToFormat(rows, key)], { type: f.mime + ';charset=utf-8' }));
    }
    setStatus('Downloaded as ' + f.label + ' — from the table exactly as edited.');
  });
  $('copyBtn').addEventListener('click', async () => {
    const tsv = readGrid().map(r => r.join('\t')).join('\n');
    try { await navigator.clipboard.writeText(tsv); setStatus('Table copied — paste it into Excel or Sheets.'); }
    catch (e) { setStatus('Copy failed in this browser — use Download instead.'); }
  });
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    parseTextToRows, splitLine, rowsToCsv, rowsToTsv, rowsToJson,
    rowsToMarkdown, rowsToHtml, rowsToTxt, rowsToFormat, FORMATS
  };
}
