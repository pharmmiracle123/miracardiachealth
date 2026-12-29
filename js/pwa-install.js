/* Install button: one-tap install, then APK download, then manual steps. */
(function () {
  var btn = document.getElementById('pwaInstall');
  if (!btn) return;
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) {
    btn.style.display = 'none';
    return;
  }

  var ua = navigator.userAgent;
  var ios = /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  var inApp = /FBAN|FBAV|Instagram|; wv\)/i.test(ua);
  var FILE = 'MiracardiacHealth.apk';
  var promptEvent = null;

  btn.style.display = 'flex';
  btn.textContent = '📲 Install app';
  if (btn.classList.contains('inst')) {
    btn.style.position = 'sticky';
    btn.style.bottom = '84px';
    btn.style.zIndex = '999';
  }

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    promptEvent = e;
  });

  window.addEventListener('appinstalled', function () {
    btn.style.display = 'none';
  });

  function manualSteps() {
    alert('To install: tap the ⋮ menu in Chrome, then "Install app" or "Add to Home screen". If it is already installed, open it from your home screen.');
  }

  function downloadApk() {
    fetch(FILE, { method: 'HEAD', cache: 'no-store' }).then(function (r) {
      if (!r.ok || /text\/html/.test(r.headers.get('content-type') || '')) throw new Error('missing');
      var a = document.createElement('a');
      a.href = FILE;
      a.download = FILE;
      document.body.appendChild(a);
      a.click();
      a.remove();
    }).catch(manualSteps);
  }

  btn.addEventListener('click', function () {
    if (inApp) return alert('Open this page in Chrome or Safari to install the app.');
    if (ios) return alert('On iPhone: tap the Share button, then "Add to Home Screen".');
    if (promptEvent) {
      promptEvent.prompt();
      promptEvent = null;
      return;
    }
    downloadApk();
  });
})();
