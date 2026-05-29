function stripHtmlExtension(value) {
  return String(value || '').replace(/\.html?$/i, '');
}

function decodeHtmlEntities(value) {
  const named = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
  };
  return String(value || '').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi, (m, entity) => {
    const key = entity.toLowerCase();
    if (key[0] === '#') {
      const code = key[1] === 'x' ? parseInt(key.slice(2), 16) : parseInt(key.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return named[key] || m;
  });
}

function titleFromHtml(html) {
  const match = String(html || '').match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return '';
  return decodeHtmlEntities(match[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
}

function truncateUtf8(value, maxBytes) {
  if (typeof TextEncoder === 'undefined') return value.substring(0, maxBytes);
  const encoder = new TextEncoder();
  let out = '';
  let bytes = 0;
  for (const ch of value) {
    const len = encoder.encode(ch).length;
    if (bytes + len > maxBytes) break;
    out += ch;
    bytes += len;
  }
  return out;
}

function safeDownloadBasename(preferred, fallback, maxLen = 180, maxBytes = 220) {
  let s =
    stripHtmlExtension(preferred).trim() ||
    stripHtmlExtension(fallback).trim() ||
    'page';
  s = s.replace(/\s+/g, ' ').trim();
  s = s.replace(/%/g, '％');
  s = s.replace(/[<>:"/\\|?*\x00-\x1f\u202a-\u202e]/g, '_').trim();
  s = s.replace(/[.。．]+$/g, '').trim();
  s = truncateUtf8(s.replace(/^[\s._]+|[\s._]+$/g, '').substring(0, maxLen), maxBytes).trim();
  return s || 'page';
}

function isGenericDownloadBasename(value) {
  const base = stripHtmlExtension(value).trim().toLowerCase();
  return !base || ['page', 'download', 'downloads', 'untitled', '未命名', '下载'].includes(base);
}

function downloadFilename(message) {
  const htmlTitle = titleFromHtml(message.html);
  const preferred = htmlTitle && !isGenericDownloadBasename(htmlTitle)
    ? htmlTitle
    : message.filename;
  return `${safeDownloadBasename(preferred, message.filename)}.html`;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'download') {
    const filename = downloadFilename(message);
    const blob = new Blob([message.html], { type: 'text/html;charset=utf-8' });
    const reader = new FileReader();
    reader.onloadend = () => {
      chrome.downloads.download({
        url: reader.result,
        filename: filename,
        saveAs: false,
      });
    };
    reader.readAsDataURL(blob);
  }

  if (message.action === 'batchDownload') {
    const filename = `SaveLite_Batch/${downloadFilename(message)}`;
    const blob = new Blob([message.html], { type: 'text/html;charset=utf-8' });
    const reader = new FileReader();
    reader.onloadend = () => {
      chrome.downloads.download({
        url: reader.result,
        filename: filename,
        saveAs: false,
      }, (downloadId) => {
        sendResponse({ success: true, downloadId });
      });
    };
    reader.readAsDataURL(blob);
    return true;
  }
});
