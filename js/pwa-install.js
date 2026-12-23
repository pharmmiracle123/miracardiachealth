/* Install button: always visible (stays on screen while scrolling) until the app is installed. */
(function () {
  var btn = document.getElementById('pwaInstall');
  if (!btn) return;
  if (matchMedia('(display-mode:standalone)').matches || navigator.standalone === true) return;
  var dp = null;
  btn.style.display = 'flex';
  if (btn.classList.contains('inst')) { btn.style.position = 'sticky'; btn.style.bottom = '84px'; btn.style.zIndex = '999'; }
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dp = e; });
  addEventListener('appinstalled', function () { dp = null; btn.style.display = 'none'; });
  btn.addEventListener('click', function () {
    if (dp) { dp.prompt(); dp = null; return; }
    alert(/iphone|ipad|ipod/i.test(navigator.userAgent)
      ? 'To install: open this page in Safari, tap Share, then "Add to Home Screen".'
      : 'To install: open this page in Chrome, tap the ⋮ menu, then "Install app" or "Add to Home screen".');
  });
})();
