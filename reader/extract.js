(function (root) {
  'use strict';

  var MAX_BYTES = 5 * 1024 * 1024;
  var SCANNED_CHARS_PER_PAGE = 40;

  function makeError(code, message) {
    return { ok: false, text: '', segments: [], error: { code: code, message: message } };
  }

  function getExt(name) {
    var s = String(name || '').toLowerCase();
    var idx = s.lastIndexOf('.');
    return idx >= 0 ? s.slice(idx) : '';
  }

  function readArrayBuffer(file) {
    if (file && typeof file.arrayBuffer === 'function') {
      return file.arrayBuffer();
    }
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(fr.error || new Error('File read error')); };
      fr.readAsArrayBuffer(file);
    });
  }

  function joinSegments(segments) {
    var parts = [];
    for (var i = 0; i < segments.length; i++) {
      var t = String(segments[i].text || '').trim();
      if (t) parts.push(t);
    }
    return parts.join('\n\n');
  }

  function extractTxt(buffer) {
    var decoder = new TextDecoder('utf-8');
    var raw = decoder.decode(buffer);
    var lines = raw.split(/\r?\n/);
    var segments = [];
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (line) {
        segments.push({ locator: 'line ' + (i + 1), text: line });
      }
    }
    var text = joinSegments(segments);
    if (!text) {
      return makeError('empty', 'The text file is empty.');
    }
    return { ok: true, text: text, segments: segments, error: null };
  }

  function extractPdf(buffer, libs) {
    var pdfjsLib = (libs && libs.pdfjsLib) || (root && root.pdfjsLib);
    if (!pdfjsLib || typeof pdfjsLib.getDocument !== 'function') {
      return Promise.resolve(makeError('reader_missing', 'PDF reader library is not loaded.'));
    }
    if (pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsLib.GlobalWorkerOptions.workerSrc || '';
    }
    var loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
      useSystemFonts: true,
      isEvalSupported: false,
      disableFontFace: true
    });
    return loadingTask.promise.then(function (pdf) {
      var numPages = pdf.numPages || 0;
      if (numPages === 0) {
        return makeError('empty', 'The PDF file has no pages.');
      }
      var chain = Promise.resolve([]);
      for (var p = 1; p <= numPages; p++) {
        (function (pageNum) {
          chain = chain.then(function (acc) {
            return pdf.getPage(pageNum).then(function (page) {
              return page.getTextContent().then(function (tc) {
                var items = (tc && tc.items) || [];
                var chunks = [];
                for (var j = 0; j < items.length; j++) {
                  if (items[j] && items[j].str) {
                    chunks.push(items[j].str);
                  }
                }
                var pageText = chunks.join(' ').replace(/\s+/g, ' ').trim();
                acc.push({ locator: 'p.' + pageNum, text: pageText });
                return acc;
              });
            });
          });
        })(p);
      }
      return chain.then(function (segments) {
        var totalChars = 0;
        for (var i = 0; i < segments.length; i++) {
          totalChars += segments[i].text.length;
        }
        var avg = totalChars / numPages;
        if (avg < SCANNED_CHARS_PER_PAGE) {
          return makeError('scanned', 'Scanned file: text not readable');
        }
        var text = joinSegments(segments);
        return { ok: true, text: text, segments: segments, error: null };
      });
    });
  }

  function extractDocx(buffer, libs) {
    var mammoth = (libs && libs.mammoth) || (root && root.mammoth);
    if (!mammoth || typeof mammoth.extractRawText !== 'function') {
      return Promise.resolve(makeError('reader_missing', 'Word reader library is not loaded.'));
    }
    return mammoth.extractRawText({ arrayBuffer: buffer }).then(function (result) {
      var raw = (result && result.value) || '';
      var paras = raw.split(/\r?\n+/);
      var segments = [];
      var idx = 0;
      for (var i = 0; i < paras.length; i++) {
        var p = paras[i].trim();
        if (p) {
          idx += 1;
          segments.push({ locator: 'para ' + idx, text: p });
        }
      }
      var text = joinSegments(segments);
      if (!text) {
        return makeError('empty', 'The Word document contains no readable text.');
      }
      return { ok: true, text: text, segments: segments, error: null };
    });
  }

  function extractXlsx(buffer, libs) {
    var XLSX = (libs && libs.XLSX) || (root && root.XLSX);
    if (!XLSX || typeof XLSX.read !== 'function') {
      return Promise.resolve(makeError('reader_missing', 'Spreadsheet reader library is not loaded.'));
    }
    var wb = XLSX.read(new Uint8Array(buffer), { type: 'array' });
    var sheetNames = wb.SheetNames || [];
    var segments = [];
    for (var s = 0; s < sheetNames.length; s++) {
      var sheetName = sheetNames[s];
      var ws = wb.Sheets[sheetName];
      if (!ws) continue;
      var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      for (var r = 0; r < rows.length; r++) {
        var row = rows[r];
        if (!Array.isArray(row)) continue;
        var cells = [];
        for (var c = 0; c < row.length; c++) {
          var v = String(row[c] === null || row[c] === undefined ? '' : row[c]).trim();
          if (v) cells.push(v);
        }
        if (cells.length > 0) {
          segments.push({
            locator: sheetName + '!R' + (r + 1),
            text: cells.join(' | ')
          });
        }
      }
    }
    var text = joinSegments(segments);
    if (!text) {
      return makeError('empty', 'The spreadsheet contains no readable text.');
    }
    return { ok: true, text: text, segments: segments, error: null };
  }

  function normalizeRelayFact(entry, verifyQuote) {
    if (!entry || typeof entry !== 'object') return null;
    var ambiguousNull = entry.state === 'ambiguous' && (entry.value === null || entry.value === undefined);
    var quote = typeof entry.quote === 'string' ? entry.quote : '';
    var quoteValid = Boolean(quote && typeof verifyQuote === 'function' && verifyQuote(quote));
    if (ambiguousNull) {
      return {
        value: null,
        quote: quoteValid ? quote : '',
        locator: quoteValid && typeof entry.locator === 'string' ? entry.locator : '',
        confidence: typeof entry.confidence === 'number' ? entry.confidence : 0,
        state: 'ambiguous'
      };
    }
    if (entry.state === 'missing' || entry.value === null || entry.value === undefined || !quoteValid) return null;
    return {
      value: entry.value,
      quote: quote,
      locator: typeof entry.locator === 'string' ? entry.locator : '',
      confidence: typeof entry.confidence === 'number' ? entry.confidence : 0,
      state: entry.state === 'ambiguous' ? 'ambiguous' : 'found'
    };
  }

  function extract(file, libs) {
    if (!file) {
      return Promise.resolve(makeError('empty', 'No file selected.'));
    }
    var size = typeof file.size === 'number' ? file.size : 0;
    if (size === 0) {
      return Promise.resolve(makeError('empty', 'The selected file is empty.'));
    }
    if (size > MAX_BYTES) {
      return Promise.resolve(makeError('too_large', 'The file exceeds the 5 MB limit.'));
    }
    var ext = getExt(file.name);
    if (ext !== '.pdf' && ext !== '.docx' && ext !== '.xlsx' && ext !== '.txt') {
      return Promise.resolve(makeError('unsupported', 'Unsupported file type. Use .pdf, .docx, .xlsx, or .txt.'));
    }

    return readArrayBuffer(file).then(function (buffer) {
      if (!buffer || buffer.byteLength === 0) {
        return makeError('empty', 'The selected file is empty.');
      }
      if (ext === '.txt') return extractTxt(buffer);
      if (ext === '.pdf') return extractPdf(buffer, libs);
      if (ext === '.docx') return extractDocx(buffer, libs);
      if (ext === '.xlsx') return extractXlsx(buffer, libs);
      return makeError('unsupported', 'Unsupported file type. Use .pdf, .docx, .xlsx, or .txt.');
    }).catch(function (err) {
      return makeError('extract_error', 'Could not read file: ' + String(err && err.message ? err.message : err));
    });
  }

  var api = {
    extract: extract,
    normalizeRelayFact: normalizeRelayFact,
    MAX_BYTES: MAX_BYTES,
    SCANNED_CHARS_PER_PAGE: SCANNED_CHARS_PER_PAGE
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.Reader = api;
  } else if (root && typeof root === 'object') {
    root.Reader = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
