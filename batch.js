const urlList = document.getElementById('urlList');
const urlCount = document.getElementById('urlCount');
const startBtn = document.getElementById('startBtn');
const stopBtn = document.getElementById('stopBtn');
const progressSection = document.getElementById('progressSection');
const progressBar = document.getElementById('progressBar');
const currentNum = document.getElementById('currentNum');
const totalNum = document.getElementById('totalNum');
const successNum = document.getElementById('successNum');
const failNum = document.getElementById('failNum');
const logArea = document.getElementById('logArea');

let stopped = false;

function safeDownloadBasename(preferred, fallback, maxLen = 120) {
  let s =
    (preferred != null && String(preferred).trim()) ||
    (fallback != null && String(fallback).trim()) ||
    'page';
  s = String(s).replace(/\s+/g, ' ').trim();
  s = s.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
  s = s.replace(/^[\s._]+|[\s._]+$/g, '').substring(0, maxLen);
  return s || 'page';
}

urlList.addEventListener('input', () => {
  const urls = getUrls();
  urlCount.textContent = urls.length;
});

function getUrls() {
  return urlList.value
    .split('\n')
    .map(u => u.trim())
    .filter(u => u && u.startsWith('http'));
}

function log(text, type = '') {
  const entry = document.createElement('div');
  entry.className = 'log-entry ' + type;
  const now = new Date().toLocaleTimeString('en-US', { hour12: false });
  entry.textContent = `[${now}] ${text}`;
  logArea.appendChild(entry);
  logArea.scrollTop = logArea.scrollHeight;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function waitForTabLoad(tabId) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error('Tab load timeout (30s)'));
    }, 30000);

    function listener(updatedTabId, changeInfo) {
      if (updatedTabId === tabId && changeInfo.status === 'complete') {
        clearTimeout(timeout);
        chrome.tabs.onUpdated.removeListener(listener);
        resolve();
      }
    }
    chrome.tabs.onUpdated.addListener(listener);
  });
}

async function processUrl(url, index, total) {
  const waitTime = parseInt(document.getElementById('waitTime').value) || 8;
  const options = {
    keepImages: document.getElementById('batchKeepImages').checked,
    keepStyles: document.getElementById('batchKeepStyles').checked,
    articleOnly: document.getElementById('batchArticleOnly').checked,
    removeAds: true,
    minify: true,
  };

  log(`(${index + 1}/${total}) 打开: ${url}`);

  const tab = await chrome.tabs.create({ url, active: false });

  try {
    await waitForTabLoad(tab.id);
    log(`  等待 ${waitTime}s 让页面渲染...`, 'info');
    await sleep(waitTime * 1000);

    if (stopped) throw new Error('用户中止');

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (opts) => { window.__saveLiteOptions = opts; },
      args: [options],
    });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['readability.js', 'content.js'],
    });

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

    if (!data || !data.html) {
      throw new Error('无法提取页面内容');
    }

    const tabInfo = await chrome.tabs.get(tab.id);
    const fallbackLabel = tabInfo.title || `page_${index + 1}`;
    const basename = safeDownloadBasename(data.suggestedFilenameBase, fallbackLabel);
    let filename = `${basename}.html`;

    const sizeKB = (data.size / 1024).toFixed(0);

    await new Promise((resolve, reject) => {
      chrome.runtime.sendMessage({
        action: 'batchDownload',
        html: data.html,
        filename: filename,
      }, (resp) => {
        if (resp && resp.success) resolve();
        else reject(new Error('下载失败'));
      });
    });

    log(`  ✓ 已保存: ${filename} (${sizeKB} KB)`, 'success');
    return true;
  } catch (err) {
    log(`  ✗ 失败: ${err.message}`, 'error');
    return false;
  } finally {
    try { await chrome.tabs.remove(tab.id); } catch (_) {}
  }
}

startBtn.addEventListener('click', async () => {
  const urls = getUrls();
  if (urls.length === 0) {
    log('请输入至少一个 URL', 'error');
    return;
  }

  stopped = false;
  startBtn.disabled = true;
  stopBtn.style.display = 'block';
  progressSection.style.display = 'block';
  logArea.innerHTML = '';
  totalNum.textContent = urls.length;

  let success = 0;
  let fail = 0;

  log(`开始批量保存，共 ${urls.length} 个页面`, 'info');
  log(`文件将保存到 下载目录/SaveLite_Batch/`, 'info');

  for (let i = 0; i < urls.length; i++) {
    if (stopped) {
      log('已中止', 'error');
      break;
    }

    const ok = await processUrl(urls[i], i, urls.length);
    if (ok) success++;
    else fail++;

    currentNum.textContent = i + 1;
    successNum.textContent = success;
    failNum.textContent = fail;
    progressBar.style.width = ((i + 1) / urls.length * 100) + '%';

    if (i < urls.length - 1 && !stopped) {
      await sleep(1000);
    }
  }

  log(`完成！成功 ${success}，失败 ${fail}，共 ${urls.length}`, 'done');
  startBtn.disabled = false;
  stopBtn.style.display = 'none';
});

stopBtn.addEventListener('click', () => {
  stopped = true;
  stopBtn.style.display = 'none';
  log('正在停止...', 'info');
});
