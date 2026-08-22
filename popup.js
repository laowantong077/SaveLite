function safeDownloadBasename(preferred, fallback, maxLen = 120) {
  let s =
    (preferred != null && String(preferred).trim()) ||
    (fallback != null && String(fallback).trim()) ||
    'page';
  s = String(s).replace(/\s+/g, ' ').trim();
  // Windows/macOS/Linux 文件名非法字符
  s = s.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  s = s.replace(/^[\s._]+|[\s._]+$/g, '').substring(0, maxLen);
  return s || 'page';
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
    options.directDownload = true;
    options.directFilename = `${safeDownloadBasename(tab.title, 'page')}.html`;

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

    // Step 3: retrieve the result (先等异步收尾完成,如经济学人图解换静态图)
    const [{ result: data }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: async () => {
        try {
          if (window.__saveLiteResultReady) await window.__saveLiteResultReady;
        } catch (_) {}
        const r = window.__saveLiteResult;
        delete window.__saveLiteResult;
        delete window.__saveLiteResultReady;
        delete window.__saveLiteOptions;
        return r;
      },
    });

    if (!data || (!data.html && !data.downloadStarted)) {
      throw new Error('无法提取页面内容');
    }

    const sizeKB = (data.size / 1024).toFixed(0);
    const sizeMB = (data.size / 1024 / 1024).toFixed(1);
    const sizeText = data.size > 1024 * 1024 ? `${sizeMB} MB` : `${sizeKB} KB`;

    if (data.downloadStarted) {
      status.className = 'status success';
      status.textContent = `已保存 (${sizeText})`;
      return;
    }

    const basename = safeDownloadBasename(data.suggestedFilenameBase, tab.title);
    let filename = `${basename}.html`;

    chrome.runtime.sendMessage({
      action: 'download',
      html: data.html,
      filename: filename,
    });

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
