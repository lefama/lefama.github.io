(function researchDemos(root) {
  const block = root.querySelector('#bpw');
  const inner = root.querySelector('#in-demo');
  if (!block || !inner) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = null, settle = null;
  function finishMove() {
    if (settle) settle();
  }
  function stop() {
    if (playing) playing.pause();
    finishMove();
  }
  function player(el, draw, delay) {
    const find = action => el.querySelector('[data-action="' + action + '"]');
    const back = find('back'), play = find('play'), next = find('next');
    let index = 0, end = 0, timer;
    const api = {
      pause() {
        clearTimeout(timer);
        if (playing === api) playing = null;
        play.textContent = index === end ? 'Replay' : 'Play';
      },
      set(n, last = end, animate = false) {
        stop();
        end = last;
        index = Math.max(0, Math.min(n, end));
        draw(index, animate && !reduced.matches);
        back.disabled = index === 0;
        next.disabled = index === end;
        api.pause();
      },
      current: () => index
    };
    function run() {
      if (index === end) return;
      playing = api;
      play.textContent = 'Pause';
      timer = setTimeout(() => {
        api.set(index + 1, end, true);
        run();
      }, delay);
    }
    play.onclick = () => {
      if (playing === api) return stop();
      stop();
      if (index === end) api.set(0);
      run();
    };
    back.onclick = () => api.set(index - 1);
    next.onclick = () => api.set(index + 1, end, true);
    find('reset').onclick = () => api.set(0);
    el.querySelector('.rx-controls').hidden = false;
    el.querySelector('.rx-choose').hidden = false;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting && playing === api) stop();
      }).observe(el);
    }
    return api;
  }
  function hidePage() {
    if (playing === loop) loop.suspend();
    else stop();
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) hidePage(); });
  window.addEventListener('pagehide', hidePage);
  function choose(el, selector, apply) {
    const buttons = [...el.querySelectorAll(selector)];
    function select(selected) {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === selected)));
      apply(selected);
    }
    buttons.forEach(b => { b.onclick = () => select(b); });
    select(buttons[0]);
  }

  // Gradient descent on (u² + 3v²)/2 with stepsize 1/2, relative to the exact minimizer.
  const plot = inner.querySelector('.rx-plot');
  const pt = plot.querySelector('.rx-point'), guide = plot.querySelector('.rx-distance');
  const path = plot.querySelector('.rx-path'), trail = plot.querySelector('.rx-trials');
  const cx = 229, cy = 154, scale = 53;
  function trial(k) {
    const u = -3.2 * Math.pow(0.5, k), v = 2.4 * Math.pow(-0.5, k);
    return {x:cx + u * scale, y:cy - v * scale, d:Math.hypot(u, v)};
  }
  let eps, limit, frame = 0;
  function drawTrial(k, animate) {
    cancelAnimationFrame(frame);
    const q = trial(k), last = trial(Math.max(0,k - 1));
    const previous = Array.from({length:k}, (_, i) => trial(i));
    const prefix = previous.map(p => p.x + ',' + p.y).join(' ');
    const accepted = q.d <= eps;
    const msg = inner.querySelector('.rx-title'), test = inner.querySelector('.rx-test');
    const note = inner.querySelector('.rx-note');
    const count = inner.querySelector('.rx-count');
    const fmt = n => n.toFixed(2);
    plot.querySelector('.rx-radius').setAttribute('r', scale * eps);
    trail.innerHTML = previous.map(p => '<circle cx="' + p.x + '" cy="' + p.y + '" r="4"/>').join('');
    function position(t) {
      const x = last.x + (q.x - last.x) * t, y = last.y + (q.y - last.y) * t;
      pt.setAttribute('cx', x);
      pt.setAttribute('cy', y);
      guide.setAttribute('x1', x);
      guide.setAttribute('y1', y);
      path.setAttribute('points', prefix + ' ' + x + ',' + y);
    }
    function finish() {
      cancelAnimationFrame(frame);
      settle = null;
      position(1);
      const comparison = fmt(q.d) + (accepted ? ' ≤ ' : ' > ') + fmt(eps);
      pt.setAttribute('r', k === 4 ? 2.45 : k === 3 ? 4.5 : 5.8);
      pt.setAttribute('stroke-width', k === 4 ? .8 : 1.6);
      pt.setAttribute('fill', accepted ? '#17644d' : '#b54423');
      inner.classList.toggle('rx-accepted', accepted);
      count.textContent = k === 0 ? 'Starting point' : 'Step ' + k;
      test.textContent = comparison;
      msg.textContent = accepted ? 'd ≤ ε · Accept this point' : 'd > ε · Keep solving';
      note.textContent = accepted ? 'The point is inside the disk. We can stop before reaching the star.' :
        'The point is outside the disk. Take another step toward the minimizer.';
      plot.setAttribute('aria-label', count.textContent + '. Distance ' + fmt(q.d) +
        (accepted ? ' is within' : ' exceeds') + ' the tolerance ' + fmt(eps) + '. ' + msg.textContent + '.');
    }
    if (!animate || k === 0) return finish();
    count.textContent = 'Step ' + k;
    test.textContent = fmt(last.d) + ' → ' + fmt(q.d);
    msg.textContent = 'Taking a step';
    note.textContent = 'The distance halves with each step.';
    settle = finish;
    const start = performance.now();
    function move(now) {
      const t = Math.max(0, Math.min(1, (now - start) / 600));
      if (t === 1) return finish();
      position(t * t * (3 - 2 * t));
      frame = requestAnimationFrame(move);
    }
    frame = requestAnimationFrame(move);
  }
  const solve = player(inner, drawTrial, 3400);
  choose(inner, '[data-eps]', b => {
    eps = Number(b.dataset.eps);
    limit = 0;
    while (trial(limit).d > eps) limit++;
    solve.set(solve.current(), limit);
  });

  // Block illustrations from the original research overview.
  var NS = "http://www.w3.org/2000/svg";
  function mix(v) {
    var a = [232, 238, 247], b = [45, 85, 150];
    return "rgb(" + a.map(function (c, i) { return Math.round(c + (b[i] - c) * v); }).join(",") + ")";
  }
  // "x_1" -> x with subscript 1, using dy shifts; "x_{n-1}" works too
  function setT(el, s) {
    while (el.firstChild) el.removeChild(el.firstChild);
    var re = /([A-Za-z])_(\{[^}]*\}|.)/g, last = 0, m;
    function add(str, attrs) {
      var t = document.createElementNS(NS, "tspan");
      for (var k in attrs) t.setAttribute(k, attrs[k]);
      t.textContent = str; el.appendChild(t);
    }
    while ((m = re.exec(s))) {
      if (m.index > last) add(s.slice(last, m.index), {});
      add(m[1], {"font-style": "italic"});
      var subs = m[2].replace(/[{}]/g, "").replace("-", "−").split(/([a-z])/);
      var first = true;
      subs.forEach(function (part) {
        if (!part) return;
        var at = {"font-size": "9.5"};
        if (first) { at.dy = "3.5"; first = false; }
        if (/^[a-z]$/.test(part)) at["font-style"] = "italic";
        add(part, at);
      });
      add(" ", {dy: "-3.5"});
      last = re.lastIndex;
    }
    if (last < s.length) add(s.slice(last), {});
  }
  function ease(u) { return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2; }
  var NAMES = ["x_1", "x_2", "x_3", "x_4, …, x_{n-1}", "x_n"];

  function Panel(svg) {
    var me = this;
    me.kind = svg.getAttribute("data-kind");
    me.svg = svg;
    me.rows = Array.prototype.map.call(svg.querySelectorAll("g.bk"), function (g) {
      return {g: g, box: g.querySelector(".bb"), cells: Array.prototype.map.call(g.querySelectorAll(".cl"), function (c) {
        return {el: c, v: +c.getAttribute("data-v"), a: 0, b: 0}; })};
    });
    me.st1 = svg.querySelector(".st1"); me.st2 = svg.querySelector(".st2");
    me.ptr = svg.querySelector(".ptr");
    me.rowY = me.rows.map(function (r) { var b = r.box; return +b.getAttribute("y") + +b.getAttribute("height") / 2; });
    me.t = 0; me.k = 0; me.cur = -1; me.prev = 0; me.seed = 7;
    if (me.kind === "rnd") me.faces = svg.querySelectorAll(".face");
    if (me.kind === "par") {
      me.cpus = svg.querySelectorAll(".cpu"); me.links = svg.querySelectorAll(".lk");
      me.cb = svg.querySelector(".cb"); me.c1 = svg.querySelector(".c1"); me.c2 = svg.querySelector(".c2"); me.c3 = svg.querySelector(".c3");
      me.dotg = svg.querySelector(".dots"); me.dots = [];
      for (var i = 0; i < me.links.length; i++) {
        var c = document.createElementNS(NS, "circle"); c.setAttribute("r", 3.6); c.setAttribute("opacity", 0);
        me.dotg.appendChild(c); me.dots.push(c);
      }
    }
  }
  Panel.prototype.rand = function () { this.seed = (this.seed * 16807) % 2147483647; return (this.seed - 1) / 2147483646; };
  Panel.prototype.highlight = function (act, dimOthers) {
    for (var i = 0; i < this.rows.length; i++) {
      var on = act.indexOf(i) >= 0, r = this.rows[i];
      r.box.setAttribute("fill", on ? "#fdeee8" : "#f4f7fb");
      r.box.setAttribute("stroke", on ? "#c8462b" : "#9fb3d6");
      r.box.setAttribute("stroke-width", on ? 2 : 1.2);
      r.g.setAttribute("opacity", dimOthers && !on ? 0.5 : 1);
    }
  };
  Panel.prototype.target = function (rows) {
    var me = this;
    rows.forEach(function (i) {
      me.rows[i].cells.forEach(function (c) {
        c.a = c.v;
        var nv = c.v + (me.rand() - 0.5) * 0.9;
        if (nv < 0.08 || nv > 0.92) nv = c.v - (nv - c.v);
        c.b = Math.min(0.92, Math.max(0.08, nv));
      });
    });
  };
  Panel.prototype.blend = function (rows, u) {
    var me = this, e = ease(Math.min(1, Math.max(0, u)));
    rows.forEach(function (i) {
      me.rows[i].cells.forEach(function (c) { c.v = c.a + (c.b - c.a) * e; c.el.setAttribute("fill", mix(c.v)); });
    });
  };
  Panel.prototype.movePtr = function (from, to, u) {
    var e = ease(Math.min(1, Math.max(0, u))), y = this.rowY[from] + (this.rowY[to] - this.rowY[from]) * e;
    this.ptr.setAttribute("transform", "translate(0 " + y.toFixed(1) + ")");
  };
  Panel.prototype.begin = function () {
    if (this.ptr) this.ptr.setAttribute("opacity", 1);
    this.t = 0; this.cur = -1; this.enter();
  };
  // one step (cyclic, randomized) or one round (parallel) at a time
  Panel.prototype.enter = function () {
    var me = this;
    if (me.kind === "cyc") {
      me.prev = me.cur < 0 ? 0 : me.cur;
      me.cur = (me.cur + 1) % me.rows.length;
      if (me.cur === 0) me.k++;
      me.dur = 1150;
      me.target([me.cur]);
      setT(me.st1, "sweep " + me.k + ": update " + NAMES[me.cur]);
      setT(me.st2, "the other blocks stay fixed");
    } else if (me.kind === "rnd") {
      me.prev = me.cur < 0 ? 0 : me.cur; me.k++;
      var r = Math.floor(me.rand() * me.rows.length);
      me.cur = r; me.dur = 1350; me.shown = false; me.face = -1;
      me.target([me.cur]);
      setT(me.st1, "step " + me.k + ": picking a block…");
      setT(me.st2, "the other blocks stay fixed");
    } else {
      me.k++; me.dur = 4600; me.phase = -1;
      me.all = me.rows.map(function (_, i) { return i; });
      me.target(me.all);
    }
  };
  Panel.prototype.advance = function (dt) {
    var me = this;
    me.t += dt;
    if (me.t >= me.dur) { me.t -= me.dur; me.enter(); }
    var t = me.t;
    if (me.kind === "cyc") {
      me.movePtr(me.prev, me.cur, t / 280);
      me.highlight(t > 200 ? [me.cur] : [], true);
      me.blend([me.cur], (t - 280) / 600);
    } else if (me.kind === "rnd") {
      if (t < 420) {
        var f = Math.floor(t / 70) % 6;
        if (f !== me.face) { me.face = f; var ff = Math.floor(me.rand() * 6); for (var i = 0; i < 6; i++) me.faces[i].setAttribute("opacity", i === ff ? 1 : 0); }
        me.highlight([], true);
        me.movePtr(me.prev, me.prev, 1);
      } else {
        if (!me.shown) {
          me.shown = true;
          var face = me.cur === 4 ? 6 : me.cur === 3 ? 4 : me.cur + 1;
          for (var j = 0; j < 6; j++) me.faces[j].setAttribute("opacity", j === face - 1 ? 1 : 0);
          setT(me.st1, "step " + me.k + ": update " + (me.cur === 3 ? "one of " : "") + NAMES[me.cur]);
        }
        me.movePtr(me.prev, me.cur, (t - 420) / 260);
        me.highlight(t > 560 ? [me.cur] : [], true);
        me.blend([me.cur], (t - 640) / 560);
      }
    } else {
      var ph = t < 1400 ? 0 : t < 2200 ? 1 : t < 3800 ? 2 : 3;
      if (ph !== me.phase) {
        me.phase = ph;
        var msgs = [["each processor updates its block", "round " + me.k + ": all blocks at once"],
                    ["the results go to the coordinator", "round " + me.k],
                    ["the coordinator decides", "round " + me.k],
                    ["new prices go back to the blocks", "then the next round"]][ph];
        setT(me.st1, msgs[0]); setT(me.st2, msgs[1]);
        for (var c = 0; c < me.cpus.length; c++) {
          var rr = me.cpus[c].querySelector("rect");
          rr.setAttribute("fill", ph === 0 ? "#c8462b" : "#fff"); rr.setAttribute("stroke", ph === 0 ? "#c8462b" : "#8aa2c4");
          me.cpus[c].querySelector("text").style.fill = ph === 0 ? "#fff" : "#1f3f73";
        }
        me.highlight(ph === 0 ? me.all : [], false);
        var act = ph === 2;
        me.cb.setAttribute("fill", act ? "#224b8d" : "#f4f7fb");
        me.c1.setAttribute("style", act ? "fill:#fff" : "fill:#1f3f73");
        me.c2.setAttribute("style", act ? "fill:#fff" : ""); me.c3.setAttribute("style", act ? "fill:#fff" : "");
        if (!act) { me.c2.textContent = "checks agreement,"; me.c3.textContent = "sets prices"; }
        for (var d = 0; d < me.dots.length; d++) {
          me.dots[d].setAttribute("opacity", ph === 1 || ph === 3 ? 1 : 0);
          me.dots[d].setAttribute("fill", ph === 3 ? "#c9971c" : "#224b8d");
        }
      }
      if (ph === 0) me.blend(me.all, (t - 200) / 900);
      if (ph === 2) {
        var half = t < 3000;
        me.c2.textContent = half ? "checks that the" : "sets new prices";
        me.c3.textContent = half ? "blocks agree" : "for the blocks";
      }
      if (ph === 1 || ph === 3) {
        var u = ease(ph === 1 ? (t - 1400) / 800 : (t - 3800) / 800);
        for (var q = 0; q < me.links.length; q++) {
          var L = me.links[q], x1 = +L.getAttribute("x1"), y1 = +L.getAttribute("y1"), x2 = +L.getAttribute("x2"), y2 = +L.getAttribute("y2");
          var w = ph === 1 ? u : 1 - u;
          me.dots[q].setAttribute("cx", (x1 + (x2 - x1) * w).toFixed(1)); me.dots[q].setAttribute("cy", (y1 + (y2 - y1) * w).toFixed(1));
        }
      }
    }
  };

  const stage = block.querySelector('.bpf');
  const originals = [...stage.querySelectorAll('svg.bp')];
  const toggle = block.querySelector('#bp-play');
  const nextBlock = block.querySelector('[data-action="next"]');
  let panel, mode, lastTime = null, rafId, visible = !('IntersectionObserver' in window);
  let auto = !reduced.matches;

  const loop = {
    pause() {
      auto = false;
      loop.suspend();
      toggle.textContent = 'Play';
    },
    suspend() {
      cancelAnimationFrame(rafId);
      lastTime = null;
      if (playing === loop) playing = null;
    },
    resume() {
      if (!auto || document.hidden || !visible || playing === loop) return;
      if (playing) return loop.pause();
      playing = loop;
      toggle.textContent = 'Pause';
      rafId = requestAnimationFrame(tick);
    }
  };
  function tick(now) {
    if (playing !== loop) return;
    const elapsed = lastTime === null ? 0 : Math.min(80, now - lastTime);
    lastTime = now;
    panel.advance(elapsed);
    rafId = requestAnimationFrame(tick);
  }
  function showMethod(i, play) {
    stop();
    mode = i;
    const svg = originals[i].cloneNode(true);
    stage.replaceChildren(svg);
    panel = new Panel(svg);
    panel.begin();
    // Give a paused reader a meaningful frame, including in reduced-motion mode.
    panel.advance(panel.kind === 'rnd' ? 750 : 330);
    nextBlock.textContent = panel.kind === 'par' ? 'Next phase' : 'Next step';
    auto = play;
    toggle.textContent = auto ? 'Pause' : 'Play';
    loop.resume();
  }
  block.querySelector('.rx-controls').hidden = false;
  block.querySelector('.rx-choose').hidden = false;
  choose(block, '[data-mode]', b => showMethod(Number(b.dataset.mode), !reduced.matches));
  toggle.onclick = () => {
    if (playing === loop) return loop.pause();
    stop();
    auto = true;
    loop.resume();
  };
  block.querySelector('[data-action="reset"]').onclick = () => showMethod(mode, auto);
  nextBlock.onclick = () => {
    stop();
    loop.pause();
    if (panel.kind === 'par') {
      const phases = [1050, 1800, 2600, 3400, 4200];
      const next = phases.find(t => t > panel.t + 1);
      panel.advance((next || panel.dur + phases[0]) - panel.t);
    } else {
      panel.blend([panel.cur], 1);
      panel.advance(panel.dur - panel.t + (panel.kind === 'rnd' ? 1240 : 950));
    }
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      if (visible) loop.resume();
      else loop.suspend();
    }).observe(stage);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) loop.resume();
  });
  window.addEventListener('pageshow', () => loop.resume());
  reduced.addEventListener?.('change', e => { if (e.matches) loop.pause(); });
})(document.getElementById("research-examples"));
