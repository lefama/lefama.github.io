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
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  function choose(el, selector, apply) {
    const buttons = [...el.querySelectorAll(selector)];
    function select(selected) {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === selected)));
      apply(selected);
    }
    buttons.forEach(b => { b.onclick = () => select(b); });
    select(buttons[0]);
  }

  // One table and one frame per update, with the same initial vector for all rules.
  const initial = [[8,4,12], [12,16,8], [4,8,16], [16,12,4]];
  const labels = ['x₁', 'x₂', 'x₃', 'x₄'];
  const orders = [[0,1,2,3,0,1], [2,0,2,3,3,1], [-1,-1,-1]];
  const notes = [
    'Visit each block in order, then return to the first.',
    'One sample sequence is shown. A block can be drawn twice in a row.',
    'Each processor reads the same starting vector. Combine all four results at the end of the round.'
  ];
  let mode = 0;
  const matrix = block.querySelector('.rx-matrix');
  function half(x, row) {
    return x.map((values, j) => row < 0 || row === j ? values.map(v => v / 2) : values);
  }
  function cells(values) {
    return '<span class="rx-values">' + values.map(n => '<span>' + n + '</span>').join('') + '</span>';
  }
  function drawBlocks(k, animate) {
    const order = orders[mode], row = order[k], parallel = row < 0;
    const before = order.slice(0, k).reduce(half, initial), after = half(before, row);
    const label = parallel ? 'Update all four blocks' : 'Update ' + labels[row];
    const names = [];
    matrix.innerHTML = '<div class="rx-head"><span>Block</span><span>Before</span><span></span><span>After</span></div>' +
      before.map((v, i) => {
        const active = parallel || i === row;
        if (active) names.push(labels[i] + ' from ' + v.join(', ') + ' to ' + after[i].join(', '));
        return '<div class="rx-row' + (active ? ' rx-active' : '') + '">' +
          '<i>' + labels[i] + '</i>' + cells(v) + '<span>' +
          (active ? '→' : '=') + '</span>' + cells(after[i]) + '</div>';
      }).join('');
    matrix.setAttribute('aria-label', names.join('. ') + (parallel ? '.' : '. Other blocks stay fixed.'));
    block.querySelector('.rx-count').textContent = (parallel ? 'Round ' : 'Step ') + (k + 1) + ' of ' + order.length;
    block.querySelector('.rx-title').textContent = label;
    block.querySelector('.rx-note').textContent = notes[mode];
    block.querySelector('.rx-sequence').innerHTML = order.map((j,i) =>
      '<span' + (i === k ? ' class="rx-now"' : '') + '>' + (parallel ? 'All' : labels[j]) + '</span>'
    ).join(' · ');
    if (animate) matrix.querySelectorAll('.rx-active .rx-values:last-child').forEach(group => {
      if (group.animate) group.animate([{transform:'translateX(-6px)',opacity:0.3}, {transform:'none',opacity:1}], 380);
    });
  }
  const blocks = player(block, drawBlocks, 2400);
  choose(block, '[data-mode]', b => {
    mode = Number(b.dataset.mode);
    blocks.set(0, orders[mode].length - 1);
  });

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
})(document.getElementById("research-examples"));;
