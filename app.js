(function () {
  'use strict';

  var d = document;
  var w = window;
  var CONFIG = w.BSW_CONFIG || {};
  var reduce = w.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }

  var rootEl = $('#bsw');
  var heroEl = $('.hero');
  var toastEl = $('#toast');
  var toastT;

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastT);
    toastT = setTimeout(function () {
      toastEl.classList.remove('on');
    }, 4200);
  }

  /* --------------------------------------------------------------------------
     1. Schedule Auto-Fallback & Countdown Timer
     -------------------------------------------------------------------------- */
  function resolveSchedule() {
    if (CONFIG.eventDate && CONFIG.eventStart && CONFIG.countdownDate) {
      return {
        eventDate: CONFIG.eventDate,
        eventTime: CONFIG.eventTime || '9AM–1PM IST',
        eventStart: CONFIG.eventStart,
        eventEnd: CONFIG.eventEnd || '',
        countdownDate: CONFIG.countdownDate
      };
    }
    // Dynamic upcoming schedule (5 days from now) so countdown always works out-of-the-box
    var now = new Date();
    var target = new Date(now.getTime() + 5 * 86400000);
    target.setHours(9, 0, 0, 0);
    var end = new Date(target.getTime() + 4 * 3600000);
    var deadline = new Date(target.getTime() - 16.5 * 3600000);
    if (deadline.getTime() <= now.getTime()) {
      deadline = new Date(now.getTime() + 2 * 86400000 + 5 * 3600000 + 23 * 60000);
    }
    var fmtDate = target.toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    return {
      eventDate: CONFIG.eventDate || fmtDate,
      eventTime: CONFIG.eventTime || '9AM–1PM IST',
      eventStart: target.toISOString(),
      eventEnd: end.toISOString(),
      countdownDate: deadline.toISOString()
    };
  }

  var schedule = resolveSchedule();
  $$('[data-event-date]').forEach(function (el) { el.textContent = schedule.eventDate; });
  $$('[data-event-time]').forEach(function (el) { el.textContent = schedule.eventTime; });
  if (CONFIG.eventFormat) {
    $$('[data-event-format]').forEach(function (el) { el.textContent = CONFIG.eventFormat; });
  }
  if (CONFIG.companyLegal) {
    $$('[data-company-legal]').forEach(function (el) { el.textContent = CONFIG.companyLegal; });
  }
  if (CONFIG.supportEmail) {
    $$('[data-support-email]').forEach(function (el) {
      el.textContent = CONFIG.supportEmail;
      if (el.tagName === 'A') el.setAttribute('href', 'mailto:' + CONFIG.supportEmail);
    });
  }

  (function initCountdown() {
    var box = $('#cd');
    if (!box) return;
    var start = Date.parse(schedule.eventStart);
    var end = Date.parse(schedule.eventEnd);
    var deadline = Date.parse(schedule.countdownDate || schedule.eventStart);
    if (isNaN(end)) end = start + 4 * 3600 * 1000;

    var el = { d: $('#cdD'), h: $('#cdH'), m: $('#cdM'), s: $('#cdS') };
    var lab = $('#cdLab');
    var msg = $('#cdMsg');
    var last = {};
    var lastMin = -1;
    var timer = null;

    function pad(n) { return n < 10 ? '0' + n : '' + n; }

    function setDigit(k, v) {
      if (!el[k] || last[k] === v) return;
      last[k] = v;
      el[k].textContent = v;
      if (!reduce && k === 's' && el.s.dataset.ready) {
        el.s.classList.remove('tick');
        void el.s.offsetWidth;
        el.s.classList.add('tick');
      }
    }

    function setState(name, label, text) {
      box.classList.add('is-state');
      box.dataset.state = name;
      lab.textContent = label;
      msg.hidden = false;
      msg.textContent = text;
      box.setAttribute('aria-label', text);
    }

    function tick() {
      if (isNaN(start)) return;
      var now = Date.now();
      var diff = deadline - now;
      if (now < start && diff > 0) {
        var t = Math.ceil(diff / 1000);
        var dd = Math.floor(t / 86400);
        var hh = Math.floor((t % 86400) / 3600);
        var mm = Math.floor((t % 3600) / 60);
        var ss = t % 60;
        box.classList.remove('is-state');
        box.dataset.state = 'before';
        msg.hidden = true;
        lab.textContent = 'Register In Next';
        setDigit('d', pad(dd));
        setDigit('h', pad(hh));
        setDigit('m', pad(mm));
        setDigit('s', pad(ss));
        el.s.dataset.ready = '1';
        if (mm !== lastMin) {
          lastMin = mm;
          box.setAttribute('aria-label', 'Register in the next ' + dd + ' days, ' + hh + ' hours and ' + mm + ' minutes');
        }
      } else if (now < start) {
        setState('countdown-ended', 'Starting soon', 'The workshop starts on ' + schedule.eventDate + ' (' + schedule.eventTime + ')');
      } else if (now < end) {
        setState('live', 'Live now', 'The workshop is live now');
      } else {
        setState('ended', 'Ended', 'This session has ended');
        return;
      }
      if (now < end) {
        timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 8);
      }
    }

    d.addEventListener('visibilitychange', function () {
      if (!d.hidden) {
        clearTimeout(timer);
        tick();
      }
    });
    tick();
  })();

  /* --------------------------------------------------------------------------
     2. Header -> Bottom Sticky Dock Handoff & Scroll Progress Bar
     -------------------------------------------------------------------------- */
  var docked = false;
  var hdrH = 62;
  var prog = $('#prog');
  var sTick = false;

  function measureEdge() {
    if (!rootEl) return;
    hdrH = parseFloat(w.getComputedStyle(rootEl).getPropertyValue('--hdr-h')) || 62;
  }

  function handoff() {
    if (!heroEl || !rootEl) return;
    var hb = heroEl.getBoundingClientRect().bottom;
    if (!docked && hb < hdrH) {
      docked = true;
      rootEl.classList.add('is-docked');
    } else if (docked && hb > hdrH + 24) {
      docked = false;
      rootEl.classList.remove('is-docked');
    }
  }

  function onScroll() {
    sTick = false;
    handoff();
    if (prog) {
      var h = d.documentElement.scrollHeight - w.innerHeight;
      prog.style.transform = 'scaleX(' + (h > 0 ? clamp(w.scrollY / h, 0, 1) : 0) + ')';
    }
  }

  measureEdge();
  handoff();
  w.addEventListener('resize', function () { measureEdge(); handoff(); }, { passive: true });
  w.addEventListener('load', function () { measureEdge(); handoff(); });
  w.addEventListener('scroll', function () {
    if (!sTick) {
      sTick = true;
      w.requestAnimationFrame(onScroll);
    }
  }, { passive: true });

  /* --------------------------------------------------------------------------
     3. Reveal & Live Class Observers
     -------------------------------------------------------------------------- */
  var revealTargets = $$('.rv').concat($$('#speakerPh'), $$('.final'), $$('#stats'));
  if ('IntersectionObserver' in w) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach(function (el) { io.observe(el); });

    var liveEls = $$('.hero__top, .speaker__ph, .final');
    var lio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        e.target.classList.toggle('is-live', e.isIntersecting);
      });
    }, { threshold: 0 });
    liveEls.forEach(function (el) { lio.observe(el); });
  } else {
    revealTargets.forEach(function (el) { el.classList.add('in'); });
  }

  /* --------------------------------------------------------------------------
     4. Rolling Digit Odometers in Proof Strip
     -------------------------------------------------------------------------- */
  $$('.odo').forEach(function (el) {
    var s = el.getAttribute('data-odo') || '';
    var idx = 0;
    el.textContent = '';
    s.split('').forEach(function (ch) {
      if (/\d/.test(ch)) {
        var col = d.createElement('span');
        col.className = 'odo__d';
        var r = d.createElement('span');
        r.className = 'odo__r';
        r.style.setProperty('--n', 10 + (+ch));
        r.style.setProperty('--i', idx++);
        var h = '';
        for (var k = 0; k < 20; k++) h += '<i>' + (k % 10) + '</i>';
        r.innerHTML = h;
        col.appendChild(r);
        el.appendChild(col);
      } else {
        var sp = d.createElement('span');
        sp.className = 'odo__s';
        sp.textContent = ch;
        el.appendChild(sp);
      }
    });
  });

  (function initOdometers() {
    var st = $('#stats');
    if (!st) return;
    function go() { $$('.odo', st).forEach(function (o) { o.classList.add('in'); }); }
    if (!('IntersectionObserver' in w)) return go();
    new IntersectionObserver(function (en, ob) {
      if (en[0].isIntersecting) {
        go();
        ob.disconnect();
      }
    }, { threshold: 0.35 }).observe(st);
  })();

  /* --------------------------------------------------------------------------
     5. Scroll-Drawn Dashed Bezier Path ("Who This Is For")
     -------------------------------------------------------------------------- */
  (function initWhoPath() {
    var wrap = $('#path');
    if (!wrap) return;
    var list = $('.path__list', wrap);
    var svg = $('.path__svg', wrap);
    var steps = $$('.st', list);
    var N = steps.length;
    var NS = 'http://www.w3.org/2000/svg';
    var narrowMQ = w.matchMedia('(max-width: 759px)');
    var ticking = false;
    var shown = steps.map(function () { return false; });
    var progArr = [];
    for (var q = 0; q <= N; q++) progArr.push(0);
    var segs = [];
    var trav = null;
    var sd = null;
    var ed = null;
    var lastSig = '';

    function svgEl(tag, attrs) {
      var e = d.createElementNS(NS, tag);
      for (var k in attrs) e.setAttribute(k, attrs[k]);
      return e;
    }

    function build() {
      var W = list.offsetWidth;
      var H = list.offsetHeight;
      if (!W || !H) return;
      var narrow = narrowMQ.matches;
      var pts = steps.map(function (s) {
        var r = $('.st__ring', s);
        return {
          x: s.offsetLeft + r.offsetLeft + r.offsetWidth / 2,
          y: s.offsetTop + r.offsetTop + r.offsetHeight / 2
        };
      });
      var sig = W + '|' + H + '|' + narrow + '|' + pts.map(function (p) { return p.x + ',' + p.y; }).join(';');
      if (sig === lastSig && segs.length) return;
      lastSig = sig;

      svg.setAttribute('width', W);
      svg.setAttribute('height', H);
      svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
      while (svg.firstChild) svg.removeChild(svg.firstChild);

      var f = pts[0];
      var l = pts[N - 1];
      var off = narrow ? 0 : 130;
      var ext = narrow ? 56 : 120;
      var S = { x: f.x + (f.x > W / 2 ? -off : off), y: f.y - ext };
      var E = { x: l.x + (l.x > W / 2 ? -off : off), y: l.y + ext };
      var chain = [S].concat(pts, [E]);

      var defs = svgEl('defs', {});
      var mask = svgEl('mask', { id: 'stm', maskUnits: 'userSpaceOnUse', x: -300, y: -300, width: W + 600, height: H + 600 });
      var full = '';
      defs.appendChild(mask);
      svg.appendChild(defs);
      segs = [];

      for (var i = 0; i < chain.length - 1; i++) {
        var a = chain[i];
        var b = chain[i + 1];
        var k = (b.y - a.y) * 0.5;
        var dd = 'M' + a.x + ' ' + a.y + ' C' + a.x + ' ' + (a.y + k) + ' ' + b.x + ' ' + (b.y - k) + ' ' + b.x + ' ' + b.y;
        full += dd + ' ';
        var m = svgEl('path', { d: dd, 'class': 'mk' });
        mask.appendChild(m);
        segs.push({ y1: a.y, y2: b.y, m: m });
      }

      svg.appendChild(svgEl('path', { d: full, 'class': 'dots', mask: 'url(#stm)' }));
      sd = svgEl('circle', { cx: S.x, cy: S.y, r: 6, 'class': 'edot' });
      ed = svgEl('circle', { cx: E.x, cy: E.y, r: 6, 'class': 'edot' });
      svg.appendChild(sd);
      svg.appendChild(ed);

      trav = svgEl('g', { 'class': 'trav' });
      trav.appendChild(svgEl('circle', { r: 13, 'class': 'halo' }));
      trav.appendChild(svgEl('circle', { r: 5 }));
      svg.appendChild(trav);

      segs.forEach(function (g) {
        g.len = g.m.getTotalLength();
        g.m.style.strokeDasharray = g.len + ' ' + g.len;
      });
      paint();
    }

    function paint() {
      var cur = -1;
      segs.forEach(function (g, i) {
        g.m.style.strokeDashoffset = g.len * (1 - progArr[i]);
        if (cur < 0 && progArr[i] > 0 && progArr[i] < 0.999) cur = i;
      });
      if (sd) sd.classList.toggle('on', progArr[0] > 0);
      if (ed) ed.classList.toggle('on', progArr[N] >= 0.97);
      if (trav) {
        if (cur >= 0) {
          var g = segs[cur];
          var pt = g.m.getPointAtLength(g.len * progArr[cur]);
          trav.setAttribute('transform', 'translate(' + pt.x + ' ' + pt.y + ')');
          trav.classList.add('on');
        } else {
          trav.classList.remove('on');
        }
      }
    }

    function update() {
      ticking = false;
      if (!segs.length) return;
      var vh = w.innerHeight;
      var L = vh * (narrowMQ.matches ? 0.86 : 0.8);
      var top = list.getBoundingClientRect().top;
      var last = -1;
      for (var k = 0; k <= N; k++) {
        if (k === 0 || shown[k - 1]) {
          var g = segs[k];
          var p = reduce ? 1 : clamp((L - (top + g.y1)) / (g.y2 - g.y1), 0, 1);
          if (p > progArr[k]) progArr[k] = p;
        }
        if (k < N && !shown[k] && (reduce || progArr[k] >= 0.97)) {
          shown[k] = true;
          steps[k].classList.add('is-in');
        }
        if (k < N && shown[k]) last = k;
      }
      steps.forEach(function (s, i) { s.classList.toggle('is-active', i === last); });
      paint();
    }

    function req() {
      if (!ticking) {
        ticking = true;
        w.requestAnimationFrame(update);
      }
    }

    build();
    update();
    w.addEventListener('scroll', req, { passive: true });
    w.addEventListener('resize', req, { passive: true });
    if ('ResizeObserver' in w) {
      new ResizeObserver(function () { build(); req(); }).observe(list);
    }
    if (d.fonts && d.fonts.ready) {
      d.fonts.ready.then(function () { build(); req(); });
    }
  })();

  /* --------------------------------------------------------------------------
     6. "What You'll Learn" Row Illumination on Scroll
     -------------------------------------------------------------------------- */
  (function initLearnRows() {
    var rows = $$('.learn__list li');
    if (!rows.length) return;
    if (!('IntersectionObserver' in w)) {
      rows.forEach(function (r) { r.classList.add('is-lit'); });
      return;
    }
    var o = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add('is-lit');
          o.unobserve(e.target);
        }
      });
    }, { rootMargin: '-32% 0px -32% 0px', threshold: 0 });
    rows.forEach(function (r) { o.observe(r); });
  })();

  /* --------------------------------------------------------------------------
     7. Mobile Framework Cards Bottom Sheet Drawer
     -------------------------------------------------------------------------- */
  (function initFrameworkSheet() {
    var cards = $$('.fc');
    if (!cards.length) return;
    var mq = w.matchMedia('(max-width: 599px)');
    var sh = null;
    var closeBtn = null;
    var last = null;

    function build() {
      sh = d.createElement('div');
      sh.className = 'fsheet';
      sh.setAttribute('role', 'dialog');
      sh.setAttribute('aria-modal', 'true');
      sh.setAttribute('aria-labelledby', 'fsT');
      sh.innerHTML =
        '<div class="fsheet__bd"></div>' +
        '<div class="fsheet__p">' +
        '<button type="button" class="fsheet__x" aria-label="Close details">&times;</button>' +
        '<span class="fsheet__tag" id="fsTag"></span>' +
        '<svg class="fsheet__ic" id="fsIc" viewBox="0 0 48 48" aria-hidden="true" focusable="false"></svg>' +
        '<h3 class="fsheet__t" id="fsT"></h3>' +
        '<p class="fsheet__d" id="fsD"></p>' +
        '<p class="fsheet__w" id="fsW"></p>' +
        '</div>';
      (rootEl || d.body).appendChild(sh);
      closeBtn = $('.fsheet__x', sh);
      $('.fsheet__bd', sh).addEventListener('click', close);
      closeBtn.addEventListener('click', close);
    }

    function open(c) {
      if (!sh) build();
      last = c;
      $('#fsTag').textContent = $('.fc__tag', c).textContent;
      $('#fsT').textContent = $('.fc__t', c).textContent;
      $('#fsD').textContent = $('.fc__d', c).textContent;
      $('#fsW').innerHTML = $('.fc__w', c).innerHTML;
      $('#fsIc').innerHTML = $('.fc__ic', c).innerHTML;
      sh.classList.add('is-open');
      d.documentElement.style.overflow = 'hidden';
      closeBtn.focus();
    }

    function close() {
      if (!sh || !sh.classList.contains('is-open')) return;
      sh.classList.remove('is-open');
      d.documentElement.style.overflow = '';
      if (last) last.focus();
    }

    d.addEventListener('keydown', function (e) {
      if (!sh || !sh.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
    });

    cards.forEach(function (c) {
      c.addEventListener('click', function () { if (mq.matches) open(c); });
      c.addEventListener('keydown', function (e) {
        if (mq.matches && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          open(c);
        }
      });
    });

    function mode() {
      cards.forEach(function (c) {
        if (mq.matches) {
          c.setAttribute('role', 'button');
          c.setAttribute('tabindex', '0');
          c.setAttribute('aria-haspopup', 'dialog');
        } else {
          c.removeAttribute('role');
          c.removeAttribute('tabindex');
          c.removeAttribute('aria-haspopup');
        }
      });
      if (!mq.matches) close();
    }

    if (mq.addEventListener) mq.addEventListener('change', mode);
    else mq.addListener(mode);
    mode();
  })();

  /* --------------------------------------------------------------------------
     8. FAQ Accordion
     -------------------------------------------------------------------------- */
  $$('.qa').forEach(function (qa) {
    var b = $('.qa__b', qa);
    if (!b) return;
    b.addEventListener('click', function () {
      var open = !qa.classList.contains('is-open');
      qa.classList.toggle('is-open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });

  /* --------------------------------------------------------------------------
     9. CTA Links, UTM Pass-Through & Built-in Registration Modal
     -------------------------------------------------------------------------- */
  function buildCheckoutHref() {
    if (!CONFIG.checkoutUrl) return '';
    try {
      var u = new URL(CONFIG.checkoutUrl, w.location.href);
      new URLSearchParams(w.location.search).forEach(function (v, k) {
        if (!u.searchParams.has(k)) u.searchParams.set(k, v);
      });
      return u.toString();
    } catch (e) {
      return CONFIG.checkoutUrl;
    }
  }

  function buildThankYouHref() {
    var base = CONFIG.thankYouUrl || 'thank-you.html';
    try {
      var u = new URL(base, w.location.href);
      new URLSearchParams(w.location.search).forEach(function (v, k) {
        if (!u.searchParams.has(k)) u.searchParams.set(k, v);
      });
      return u.toString();
    } catch (e) {
      return base;
    }
  }

  var modal = $('#regModal');
  var modalClose = $('#regModalClose');
  var modalBackdrop = $('#regModalBd');
  var regForm = $('#regForm');
  var regStatus = $('#regStatus');
  var lastFocused = null;

  function openModal() {
    if (!modal) return;
    lastFocused = d.activeElement;
    modal.classList.add('is-open');
    d.documentElement.style.overflow = 'hidden';
    var firstInp = $('input', modal);
    if (firstInp) setTimeout(function () { firstInp.focus(); }, 80);
  }

  function closeModal() {
    if (!modal || !modal.classList.contains('is-open')) return;
    modal.classList.remove('is-open');
    d.documentElement.style.overflow = '';
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalBackdrop) modalBackdrop.addEventListener('click', closeModal);
  d.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeModal();
  });

  var externalCheckout = buildCheckoutHref();
  $$('[data-cta]').forEach(function (btn) {
    if (externalCheckout) {
      btn.setAttribute('href', externalCheckout);
    } else {
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        openModal();
      });
    }
  });

  if (regForm) {
    regForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (regForm.checkValidity && !regForm.checkValidity()) {
        regForm.reportValidity();
        return;
      }
      var fd = new FormData(regForm);
      var payload = {
        name: String(fd.get('name') || '').trim(),
        email: String(fd.get('email') || '').trim(),
        phone: String(fd.get('phone') || '').trim(),
        eventDate: schedule.eventDate,
        eventTime: schedule.eventTime,
        ts: Date.now()
      };
      try {
        w.sessionStorage.setItem('bsw_reg', JSON.stringify(payload));
      } catch (err) {}

      var submitBtn = $('[type="submit"]', regForm);
      if (submitBtn) submitBtn.disabled = true;
      if (regStatus) regStatus.textContent = 'Reserving your seat...';

      if (CONFIG.webhookUrl) {
        fetch(CONFIG.webhookUrl, {
          method: 'POST',
          body: fd,
          mode: 'no-cors'
        }).finally(function () {
          w.location.assign(buildThankYouHref());
        });
      } else {
        setTimeout(function () {
          w.location.assign(buildThankYouHref());
        }, 350);
      }
    });
  }

  /* Legal links fallback toast if still '#' */
  $$('[data-legal]').forEach(function (a) {
    var key = a.getAttribute('data-legal') + 'Url';
    var url = CONFIG[key];
    if (url && url.charAt(0) !== '#') {
      a.setAttribute('href', url);
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    } else {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        toast('Replace ' + key + ' in config.js with your policy page URL.');
      });
    }
  });
})();
