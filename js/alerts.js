/* Ask for notification permission automatically: on open, and again on the first tap
   (iPhone and some Android browsers only allow the question after a tap). */
(function () {
  if (!('Notification' in window)) return;
  var asked = false;
  function ask() {
    if (Notification.permission !== 'default') return;
    try { var p = Notification.requestPermission(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
  }
  ask();
  addEventListener('click', function () { if (!asked) { asked = true; ask(); } }, true);
})();
