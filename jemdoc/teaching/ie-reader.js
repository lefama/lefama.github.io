/* A single copy of each lesson, including its MathJax and live examples. */
(() => {
  'use strict';
  const body = document.body;
  const page = document.getElementById('layout-content');
  const programming = body.classList.contains('engr-book');
  const topicNav = programming && page?.querySelector('nav.topic-nav');
  const course = programming
    ? page?.querySelector('nav.topic-nav a[href*="/engr103/index.html"], #toptitle + p a[href$="/engr103/index.html"]')
    : page?.querySelector('#toptitle + p a[href$="/ie425/index.html"], #toptitle + p a[href$="/ie521/index.html"], #toptitle + p a[href^="/matholympiad/"][href$="/index.html"]');
  if (!course || (!programming && !document.getElementById('MathJax-script')) ||
      !CSS.supports('column-fill', 'auto') || !CSS.supports('height', '100dvh')) return;

  const toolbar = document.createElement('header');
  const controls = document.createElement('nav');
  const enter = document.createElement('button');
  const marker = document.createElement('span');
  const title = page.querySelector('#toptitle');
  const headings = [...page.querySelectorAll('h2')];
  const icon = path => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
  const back = icon('M20 12H4m7-7-7 7 7 7');
  toolbar.className = 'reader-bar';
  toolbar.innerHTML =
    '<details><summary aria-label="Site menu" title="Site menu">'+icon('M3 5h18M3 12h18M3 19h18')+'</summary><nav aria-label="Website"></nav></details>'+
    '<a class="reader-back">'+back+'<span></span></a><span class="reader-name"></span>'+
    '<details><summary>'+icon('M8 5h13M8 12h13M8 19h13M3 5h.8M3 12h.8M3 19h.8')+'Contents</summary><nav aria-label="Lesson contents"></nav></details>'+
    '<button type="button">'+icon('M5 2h14v20H5zM9 7h6M9 11h6M9 15h6')+'Scroll view</button>';
  const home = toolbar.querySelector('.reader-back');
  home.href = course.href;
  // Olympiad problems name their chapter ("Back to Algebra"); lessons name their course.
  const olympiad = course.getAttribute('href').startsWith('/matholympiad/');
  home.querySelector('span').textContent = course.textContent.match(/(?:IE|ENGR) \d+/)?.[0] ||
    (olympiad && course.textContent.replace(/^\s*Back to\s*/, '').trim()) || 'Course';
  const runningTitle = toolbar.querySelector('.reader-name');
  const subject = page.querySelector('#subtitle')?.textContent.split(': ').slice(1).join(': ');
  // Preserve the direct Practice and alternate-language links in book mode.
  if (programming) {
    const links = topicNav
      ? page.querySelectorAll('nav.topic-nav a, .study-links a[href="#practice"]')
      : page.querySelectorAll('.track a');
    const actions = toolbar.querySelector('details:last-of-type');
    links.forEach(link => {
      if (link === course) return;
      const copy = link.cloneNode(true);
      copy.className = link.hash === '#practice' ? 'reader-practice' : 'reader-language';
      if (!topicNav) copy.textContent = link.href.includes('/cpp/') ? 'View in C++' : 'View in Python';
      toolbar.insertBefore(copy, actions);
    });
  }
  const [site, toc] = toolbar.querySelectorAll('nav');
  document.querySelectorAll('#layout-menu a').forEach(a => site.append(a.cloneNode(true)));
  const sections = [title, ...headings];
  const contents = sections.map((h, i) => {
    if (!h.id) h.id = 'section-' + i;
    const link = document.createElement('a');
    link.href = '#' + h.id;
    link.textContent = i ? h.textContent : olympiad ? 'Beginning of problem' : 'Beginning of lesson';
    toc.append(link);
    return link;
  });
  page.querySelectorAll('nav.pager.bottom a').forEach(a => toc.append(a.cloneNode(true)));
  controls.className = 'reader-bar reader-controls';
  controls.setAttribute('aria-label', 'Page navigation');
  controls.innerHTML =
    '<button type="button" aria-keyshortcuts="ArrowLeft PageUp">'+back+'Previous</button>'+
    '<output aria-live="polite" aria-atomic="true"></output>'+
    '<input type="range" min="1" step="1" aria-label="Go to page">'+
    '<button type="button" aria-keyshortcuts="ArrowRight PageDown">Next'+icon('M4 12h16m-7-7 7 7-7 7')+'</button>';
  const [prev, next] = controls.querySelectorAll('button');
  const label = controls.querySelector('output');
  const range = controls.querySelector('input');
  enter.type = 'button';
  enter.className = 'reader-switch';
  enter.innerHTML = icon('M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4Q16 3 12 6v15')+'Book view';
  marker.className = 'reader-last';
  marker.setAttribute('aria-hidden', 'true');
  page.append(marker);
  if (topicNav) topicNav.append(enter);
  else course.parentElement.prepend(enter);
  body.prepend(toolbar);
  body.append(controls);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let preference;
  try { preference = localStorage.getItem('ie-reading-mode'); } catch {}
  let open = false, sheets = 2, pitch = 0, total = 1, spread = 0, last = 0;
  let anchor = title, timer, resizeTimer, pending;
  const widgets = '.study-example, .cell, .trace, .qc, .order, .flow, .namechk, .exprs, .strx';
  const landmarks = [...page.querySelectorAll('#toptitle, h2, h3, p, .blk, .fig, .exr, .tw, .stw, .sxw, .iw, .sp, .bx' +
    (programming ? ', summary, pre.code, ' + widgets : ''))];

  function hashTarget() {
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return null; }
  }
  function column(node) {
    const rect = node?.getClientRects()[0];
    if (!rect || !pitch) return 0;
    const left = page.scrollLeft + rect.left - page.getBoundingClientRect().left;
    return Math.max(0, Math.floor((left + 1) / pitch));
  }
  function readingPosition() {
    if ((open && !spread) || (!open && scrollY < 24)) return title;
    const edge = open ? page.getBoundingClientRect() : {left: 0, top: 0, width: innerWidth};
    return landmarks.find(el => {
      const r = el.getClientRects()[0];
      return r && r.width && r.top >= edge.top - 2 && r.top < edge.top + (open ? page.clientHeight : innerHeight)
        && r.left >= edge.left - 2 && r.left < edge.left + (open ? pitch : edge.width);
    }) || anchor;
  }
  function move(to, smooth = false, target = null) {
    if (!open) return;
    spread = Math.max(0, Math.min(to, last));
    const first = spread * sheets + 1;
    const end = Math.min(total, first + sheets - 1);
    const status = (end === first ? 'Page '+first : 'Pages '+first+'–'+end)+' of '+total;
    if (label.textContent !== status) label.textContent = status;
    runningTitle.textContent = !spread && subject ? subject : document.title;
    prev.disabled = spread === 0;
    next.disabled = spread === last;
    range.step = sheets;
    range.max = last * sheets + 1;
    range.value = first;
    range.setAttribute('aria-valuetext', status);
    const current = sections.reduce((index, h, i) => column(h) <= first - 1 ? i : index, 0);
    contents.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    page.scrollTo({left: Math.round(spread * sheets * pitch), top: 0,
      behavior: smooth && !reduced.matches ? 'smooth' : 'instant'});
    anchor = target;
    clearTimeout(timer);
    timer = setTimeout(() => { if (open && !anchor) anchor = readingPosition() || title; }, smooth ? 500 : 0);
  }
  function measure(target) {
    if (!open) return;
    const style = getComputedStyle(page);
    sheets = parseInt(style.columnCount, 10) || 1;
    pitch = (page.getBoundingClientRect().width + parseFloat(style.columnGap)) / sheets;
    total = column(marker) + 1;
    // Complete a final odd spread so the last left page never repeats its neighbor.
    page.classList.toggle('reader-odd', sheets === 2 && total % 2 === 1);
    last = Math.ceil(total / sheets) - 1;
    move(target ? Math.floor(column(target) / sheets) : spread, false, target);
  }
  function reflow(target) {
    if (!open) return;
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => measure(target || anchor));
  }
  function setMode(wanted, initial = false) {
    const enabled = getComputedStyle(body).getPropertyValue('--reader-ready').trim() === '1';
    const useBook = enabled && (wanted === 'book' || (!wanted && innerWidth >= 1050));
    if (open === useBook) { if (open) measure(anchor); return; }
    const target = initial ? (hashTarget() || title) : (open ? anchor : readingPosition()) || title;
    page.scrollLeft = 0;
    open = useBook;
    body.classList.toggle('book-open', open);
    if (open) {
      window.scrollTo(0, 0);
      measure(target);
    } else {
      page.classList.remove('reader-odd');
      if (target === title) window.scrollTo(0, 0);
      else target.scrollIntoView({block:'start'});
    }
  }
  function choose(mode) {
    preference = mode;
    try { localStorage.setItem('ie-reading-mode', mode); } catch {}
    setMode(mode);
  }
  enter.onclick = () => choose('book');
  toolbar.querySelector('button').onclick = () => choose('scroll');
  prev.onclick = () => move(spread - 1, true);
  next.onclick = () => move(spread + 1, true);
  range.oninput = () => move(Math.floor((Number(range.value) - 1) / sheets));

  function follow() {
    if (!open) return;
    const target = hashTarget() || title;
    if (page.contains(target)) reflow(target);
  }
  window.addEventListener('hashchange', follow);
  const menus = [...toolbar.querySelectorAll('details')];
  document.addEventListener('click', e => {
    if (!open) return;
    const a = e.target.closest('a');
    menus.forEach(d => { if (a || !d.contains(e.target)) d.open = false; });
    if (a && a.hash && a.hash === location.hash) follow();
  });
  document.addEventListener('keydown', e => {
    if (!open || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'Escape') {
      menus.forEach(d => { if (d.open) { d.open = false; d.querySelector('summary').focus(); } });
      return;
    }
    if (programming && e.target.closest('.trace, .cell, .edw')) return;
    if (menus.some(d => d.open) || e.target.closest('input,textarea,select,[contenteditable], [role=slider], [role=tab], .tw, pre, mjx-container')) return;
    const actions = {ArrowLeft:spread-1, PageUp:spread-1, ArrowRight:spread+1, PageDown:spread+1, Home:0, End:last};
    if (Object.hasOwn(actions, e.key)) {
      e.preventDefault();
      move(actions[e.key], Math.abs(actions[e.key] - spread) === 1);
    }
  });
  page.addEventListener('focusin', e => {
    if (open && Math.floor(column(e.target) / sheets) !== spread) reflow(e.target);
  });
  // Restore a spread after native find, keyboard focus or an embedded example scrolls.
  let settle;
  page.addEventListener('scroll', () => {
    if (!open) return;
    clearTimeout(settle);
    settle = setTimeout(() => {
      if (open && Math.abs(page.scrollLeft - spread * sheets * pitch) > 1)
        move(Math.round(page.scrollLeft / (sheets * pitch)));
    }, 150);
  });
  page.addEventListener('toggle', e => {
    if (open && e.target.matches('details')) {
      const related = e.target.querySelector('summary');
      const focused = document.activeElement === related;
      reflow(focused ? related : anchor || readingPosition());
    }
  }, true);
  if (programming && window.ResizeObserver) {
    // Editor output, quiz feedback and trace steps can change the column count.
    // Observe the containing example once, including its collapsed state.
    const observer = new ResizeObserver(entries => {
      if (!open) return;
      const active = document.activeElement;
      const box = entries.find(entry => entry.target.contains(active));
      reflow(box ? box.target : anchor);
    });
    page.querySelectorAll(widgets).forEach(box => {
      if (!box.parentElement.closest(widgets)) observer.observe(box);
    });
  }
  let touch;
  function interactive(el) {
    if (programming) {
      if (el.closest('textarea, .edw, .cell, .trace, .sx-grid')) return true;
      const panel = el.closest(widgets);
      if (panel && panel.scrollHeight > panel.clientHeight + 1) return true;
    }
    if (el.closest('a, button, input, select, summary, pre, .tw, .iw, .sxw, .stw, .bx, .ow, .sp, .fig')) return true;
    // Ordinary expressions are part of the page. Wide equations need their own pan.
    const math = el.closest('mjx-container');
    return math && math.scrollWidth > math.clientWidth + 1;
  }
  page.addEventListener('touchstart', e => {
    touch = open && e.touches.length === 1 && !interactive(e.target) ? e.touches[0] : null;
  }, {passive:true});
  page.addEventListener('touchend', e => {
    if (!open || !touch || e.touches.length || window.getSelection()?.toString()) return;
    const dx = touch.clientX - e.changedTouches[0].clientX;
    const dy = touch.clientY - e.changedTouches[0].clientY;
    touch = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > 1.6 * Math.abs(dy)) move(spread + Math.sign(dx), true);
  }, {passive:true});
  // A trackpad swipe can continue sending wheel events long after a page turns.
  // Accumulate small movements, then wait for a pause before turning again.
  let wheelAt = -Infinity, wheelDistance = 0, wheelHandled = false;
  page.addEventListener('wheel', e => {
    if (!open || e.defaultPrevented || e.ctrlKey || e.metaKey || menus.some(d => d.open)) return;
    const now = performance.now();
    if (now - wheelAt > 260) {
      wheelDistance = 0;
      wheelHandled = false;
    }
    wheelAt = now;
    if (interactive(e.target) || e.target.closest('textarea, [contenteditable], .cyw, .mcf, .geo-wrap, .sbi, .tcol, .lp-panel, .pp-fig')) {
      // Leave the entire gesture to the widget, including at its scroll limits.
      wheelHandled = true;
      return;
    }
    e.preventDefault();
    if (wheelHandled) return;
    const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    const delta = horizontal ? e.deltaX : e.deltaY;
    if (delta * wheelDistance < 0) wheelDistance = 0;
    wheelDistance += delta;
    // Line- and page-based mouse wheels report steps rather than pixels.
    const threshold = e.deltaMode ? 1 : (horizontal ? 14 : 36);
    if (Math.abs(wheelDistance) < threshold) return;
    wheelHandled = true;
    move(spread + Math.sign(wheelDistance), true);
  }, {passive:false});
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => setMode(preference), 100);
  });
  window.addEventListener('load', () => {
    reflow();
    window.MathJax?.startup?.promise?.then(() => reflow());
  });
  document.fonts?.addEventListener('loadingdone', () => reflow());
  setMode(preference, true);
})();
