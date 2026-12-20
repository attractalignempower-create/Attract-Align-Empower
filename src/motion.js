(function () {
  var root = document.getElementById('aae-top');
  if (!root) return;

  // ---------- Reveal on scroll: starts just before an element enters, runs once ----------
  function reveal(el) {
    el.classList.add('in-view');
    if (el.classList.contains('gold-line')) el.classList.add('revealed');
    el.querySelectorAll('.gold-line').forEach(function (l) { l.classList.add('revealed'); });
    el.dispatchEvent(new CustomEvent('aae:reveal'));
  }

  // If this runs after the reader can already see the page (deferred or delayed-until-interaction
  // JS), settle what is on screen first so nothing visible vanishes and replays.
  var late = document.readyState === 'complete' || window.scrollY > 0;
  if (late) {
    var onScreen = [];
    root.querySelectorAll('.fade-up').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) onScreen.push(el);
    });
    onScreen.forEach(function (el) { el.classList.add('aae-still', 'aae-instant'); reveal(el); });
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      onScreen.forEach(function (el) { el.classList.remove('aae-instant'); });
    }); });
  }
  root.classList.add('js-motion');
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

  // ---------- Headlines: split on <br> into clipped lines that rise in turn ----------
  // Inline wrappers that span a <br> (the gold <em>) are cloned onto each line they cover.
  function splitLines(h) {
    var lines = [[]];
    (function walk(nodes, wrap) {
      nodes.forEach(function (n) {
        if (n.nodeName === 'BR') { lines.push([]); return; }
        if (n.nodeType === 1 && n.querySelector('br')) {
          walk(Array.prototype.slice.call(n.childNodes), function (child) {
            var c = n.cloneNode(false); c.appendChild(child); return wrap(c);
          });
          return;
        }
        lines[lines.length - 1].push(wrap(n.cloneNode(true)));
      });
    })(Array.prototype.slice.call(h.childNodes), function (x) { return x; });
    h.setAttribute('aria-label', lines.map(function (l) {
      return l.map(function (n) { return n.textContent; }).join('').trim();
    }).join(' '));
    h.textContent = '';
    lines.forEach(function (l, i) {
      var outer = document.createElement('span');
      var inner = document.createElement('span');
      outer.className = 'rise-line';
      outer.setAttribute('aria-hidden', 'true');
      outer.style.setProperty('--i', i);
      l.forEach(function (n) { inner.appendChild(n); });
      outer.appendChild(inner);
      h.appendChild(outer);
    });
  }
  function rise(h) { requestAnimationFrame(function () { requestAnimationFrame(function () { h.classList.add('is-risen'); }); }); }
  root.querySelectorAll('.aae-hero h1, .page-hero h1').forEach(function (h) {
    splitLines(h);
    if (late) h.classList.add('is-risen'); else rise(h);
  });
  root.querySelectorAll('.become-section h2').forEach(function (h) {
    var host = h.closest('.fade-up');
    splitLines(h);
    if (late && host && host.classList.contains('aae-still')) return h.classList.add('is-risen');
    if (!host || host.classList.contains('in-view')) return rise(h);
    host.addEventListener('aae:reveal', function () { rise(h); }, { once: true });
  });

  // ---------- Pointer light: feed the pointer position to cards as --mx / --my ----------
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    root.querySelectorAll('.pillar-card, .shop-card').forEach(function (card) {
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        card.style.setProperty('--my', (e.clientY - r.top) + 'px');
      }, { passive: true });
    });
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

  // ---------- Gold thread: CSS scroll timeline when supported, else rAF-throttled scroll ----------
  if (nav) {
    var thread = document.createElement('div');
    thread.className = 'aae-thread';
    thread.setAttribute('aria-hidden', 'true');
    nav.appendChild(thread);
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cssTimeline = window.CSS && CSS.supports('animation-timeline: scroll()');
    if (!cssTimeline || reduce) {
      var queued = false;
      var paint = function () {
        queued = false;
        var max = document.documentElement.scrollHeight - window.innerHeight;
        thread.style.setProperty('--p', max > 0 ? Math.min(1, window.scrollY / max) : 0);
      };
      window.addEventListener('scroll', function () {
        if (!queued) { queued = true; requestAnimationFrame(paint); }
      }, { passive: true });
      paint();
    }
  }
})();
