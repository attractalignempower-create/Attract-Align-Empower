(function () {
  var root = document.getElementById('aae-top');
  if (!root) return;
  root.classList.add('js-motion');

  // ---------- Reveal on scroll: starts just before an element enters, runs once ----------
  function reveal(el) {
    el.classList.add('in-view');
    if (el.classList.contains('gold-line')) el.classList.add('revealed');
    el.querySelectorAll('.gold-line').forEach(function (l) { l.classList.add('revealed'); });
    el.dispatchEvent(new CustomEvent('aae:reveal'));
  }
  var targets = root.querySelectorAll('.fade-up, .section-head .gold-line');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        reveal(e.target);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px 10% 0px' });
    targets.forEach(function (el) { io.observe(el); });
  } else {
    targets.forEach(reveal);
  }

  // ---------- Menu: expose state, close on Escape ----------
  var nav = document.getElementById('aaeNav');
  var toggle = document.getElementById('navToggle');
  if (nav && toggle) {
    var sync = function () { toggle.setAttribute('aria-expanded', String(nav.classList.contains('mobile-open'))); };
    new MutationObserver(sync).observe(nav, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('mobile-open')) {
        nav.classList.remove('mobile-open');
        toggle.focus();
      }
    });
  }
})();
