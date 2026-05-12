chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'download') {
    const blob = new Blob([message.html], { type: 'text/html;charset=utf-8' });
    const reader = new FileReader();
    reader.onloadend = () => {
      chrome.downloads.download({
        url: reader.result,
        filename: message.filename,
        saveAs: message.saveAs !== false,
      });
    };
    reader.readAsDataURL(blob);
  }

  if (message.action === 'batchDownload') {
    const blob = new Blob([message.html], { type: 'text/html;charset=utf-8' });
    const reader = new FileReader();
    reader.onloadend = () => {
      chrome.downloads.download({
        url: reader.result,
        filename: 'SaveLite_Batch/' + message.filename,
        saveAs: false,
      }, (downloadId) => {
        sendResponse({ success: true, downloadId });
      });
    };
    reader.readAsDataURL(blob);
    return true;
  }
});
