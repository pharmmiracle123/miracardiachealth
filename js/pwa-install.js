/* Optional "Install app" button. Shown only when the browser says the app can be installed and it is not installed yet.
   Nothing redirects, nothing is remembered, no install page. */
(function () {
  var btn = document.getElementById('pwaInstall');
  if (!btn) return;
  var standalone = false;
  try {
    standalone = matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
  } catch (e) {}
  if (standalone) return; // already running as an installed app
  var dp = null;
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  function show() { btn.style.display = 'flex'; }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); dp = e; show(); });
  window.addEventListener('appinstalled', function () { dp = null; btn.style.display = 'none'; });
  if (ios) show(); // iPhone cannot prompt; the button explains the one tap needed
  btn.addEventListener('click', function () {
    if (dp) {
      dp.prompt();
      dp.userChoice.then(function () { dp = null; btn.style.display = 'none'; });
    } else if (ios) {
      alert('To install: tap the Share button in Safari, then "Add to Home Screen".');
    }
  });
})();
