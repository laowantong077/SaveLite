function truncateUtf8(value, maxBytes) {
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
    (preferred != null && String(preferred).trim()) ||
    (fallback != null && String(fallback).trim()) ||
    'page';
  s = String(s).replace(/\s+/g, ' ').trim();
  s = s.replace(/%/g, '％');
  // Windows/macOS/Linux 文件名非法字符
  s = s.replace(/[<>:"/\\|?*\x00-\x1f\u202a-\u202e]/g, '_').trim();
  // 去掉末尾的中英文句号（可能干扰扩展名识别）
  s = s.replace(/[.。．]+$/g, '').trim();
  s = truncateUtf8(s.replace(/^[\s._]+|[\s._]+$/g, '').substring(0, maxLen), maxBytes).trim();
  return s || 'page';
}

function savedHtmlTitle(html) {
  const match = String(html || '').match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  if (!match) return '';
  const textarea = document.createElement('textarea');
  textarea.innerHTML = match[1].replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  return textarea.value.trim();
}

function downloadHtml(html, filename) {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

document.getElementById('batchBtn').addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('batch.html') });
  window.close();
});

document.getElementById('saveBtn').addEventListener('click', async () => {
  const btn = document.getElementById('saveBtn');
  const status = document.getElementById('status');

  btn.disabled = true;
  btn.textContent = '处理中…';
  status.className = 'status';
  status.textContent = '';

  const options = {
    keepImages: document.getElementById('keepImages').checked,
    keepStyles: document.getElementById('keepStyles').checked,
    removeAds: document.getElementById('removeAds').checked,
    minify: document.getElementById('minify').checked,
    articleOnly: document.getElementById('articleOnly').checked,
  };

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    // Step 1: inject options
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (opts) => { window.__saveLiteOptions = opts; },
      args: [options],
    });

    // Step 2: inject content script (saves result to window.__saveLiteResult)
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['readability.js', 'content.js'],
    });

    // Step 3: retrieve the result
    const [{ result: data }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        const r = window.__saveLiteResult;
        delete window.__saveLiteResult;
        delete window.__saveLiteOptions;
        return r;
      },
    });

    if (!data || !data.html) {
      throw new Error('无法提取页面内容');
    }

    const sizeKB = (data.size / 1024).toFixed(0);
    const sizeMB = (data.size / 1024 / 1024).toFixed(1);
    const sizeText = data.size > 1024 * 1024 ? `${sizeMB} MB` : `${sizeKB} KB`;

    const basename = safeDownloadBasename(savedHtmlTitle(data.html) || data.pageTitle || tab.title, data.suggestedFilenameBase);
    let filename = basename.endsWith('.html') ? basename : `${basename}.html`;

    downloadHtml(data.html, filename);

    status.className = 'status success';
    status.textContent = `已保存 (${sizeText})`;
  } catch (err) {
    status.className = 'status error';
    status.textContent = '保存失败: ' + err.message;
    console.error(err);
  } finally {
    btn.disabled = false;
    btn.textContent = '保存网页';
  }
});
