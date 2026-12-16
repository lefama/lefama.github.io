/* ENGR 103 topic pages: runnable code, step-through traces, quick checks and small widgets.
   Python runs and is traced in the browser with Pyodide (in a Web Worker). C++ boxes show the output
   saved from g++ for the listed inputs; other code and inputs are compiled and run on Compiler
   Explorer (godbolt.org) when CFG.cppRun is 'godbolt'. */
(function () {
  'use strict';

  var CFG = {
    pyodide: 'https://cdn.jsdelivr.net/npm/pyodide@0.29.5/',
    pyVersion: '3.13',
    cppRun: 'godbolt', // null: C++ boxes show only saved outputs. 'godbolt': edited C++ code is compiled and run on Compiler Explorer (godbolt.org)
    godboltCompiler: 'g132',
    timeoutMs: 10000
  };

  /* ---------- helpers ---------- */
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html != null) e.innerHTML = html;
    return e;
  }
  function btn(label, cls, title) {
    var b = el('button', cls || '', label);
    b.type = 'button';
    if (title) b.title = title;
    return b;
  }
  function langName(l) { return l === 'cpp' ? 'C++' : 'Python'; }

  /* ---------- syntax highlighting ---------- */
  var KW = {
    py: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield',
    cpp: 'alignas alignof and asm auto bool break case catch char class const constexpr const_cast continue decltype default delete do double else enum explicit extern false float for friend goto if inline int long mutable namespace new noexcept not nullptr operator or private protected public return short signed sizeof static static_cast struct switch template this throw true try typedef typename union unsigned using virtual void volatile while'
  };
  var BI = {
    py: 'print input int float str bool len type range abs round min max sum list dict set tuple',
    cpp: 'cout cin endl string std getline'
  };
  var KWS = {}, BIS = {};
  ['py', 'cpp'].forEach(function (l) {
    KWS[l] = {}; BIS[l] = {};
    KW[l].split(' ').forEach(function (w) { KWS[l][w] = 1; });
    BI[l].split(' ').forEach(function (w) { BIS[l][w] = 1; });
  });
  var RE = {
    py: /(#[^\n]*)|((?:\b[rRbBfFuU]{1,2})?(?:"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?))|(\b\d[\d_]*(?:\.\d*)?(?:[eE][+-]?\d+)?\b|\.\d+\b)|([A-Za-z_]\w*)/g,
    cpp: /(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|(R"\([\s\S]*?(?:\)"|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|(\b\d+(?:\.\d*)?(?:[eE][+-]?\d+)?[fFlLuU]*\b|\.\d+\b)|(^[ \t]*#[^\n]*)|([A-Za-z_]\w*)/gm
  };
  function hlString(tok, lang) {
    var raw = lang === 'py' ? /^[rR]|^[bBfFuU][rR]/.test(tok) : /^R"/.test(tok);
    var h = esc(tok);
    if (!raw) h = h.replace(/\\(x[0-9a-fA-F]{2}|.)/g, '<span class="es">\\$1</span>');
    return '<span class="s">' + h + '</span>';
  }
  function highlight(code, lang) {
    var re = RE[lang], out = '', last = 0, m, prevWord = '';
    re.lastIndex = 0;
    while ((m = re.exec(code)) !== null) {
      if (m[0] === '') { re.lastIndex++; continue; }
      out += esc(code.slice(last, m.index));
      var t = m[0];
      if (m[1]) out += '<span class="c">' + esc(t) + '</span>';
      else if (m[2]) out += hlString(t, lang);
      else if (m[3]) out += '<span class="n">' + esc(t) + '</span>';
      else if (lang === 'cpp' && m[4]) out += '<span class="p">' + esc(t) + '</span>';
      else {
        if (KWS[lang][t]) out += '<span class="k">' + t + '</span>';
        else if (prevWord === 'def') out += '<span class="f">' + t + '</span>';
        else if (BIS[lang][t]) out += '<span class="b">' + t + '</span>';
        else out += t;
        prevWord = t;
        last = re.lastIndex;
        continue;
      }
      prevWord = '';
      last = re.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  function gutter(n) {
    var a = [];
    for (var i = 1; i <= n; i++) a.push(i);
    return a.join('\n');
  }
  function lineCount(s) { return s.split('\n').length; }

  /* ---------- output rendering ---------- */
  function renderOut(out, err, errLabel) {
    var h = esc(out || '').replace(/\u0001([\s\S]*?)\u0002/g, '<span class="echo">$1</span>');
    if (err) {
      if (h && !/\n$/.test(out)) h += '\n';
      h += '<span class="err">' + (errLabel ? esc(errLabel) + '\n' : '') + esc(err) + '</span>';
    }
    return h || '<span class="none">(no output)</span>';
  }

  /* ---------- Python in a Web Worker ---------- */
  /* PY_DRIVER begin: generated from py_driver.py; edit that file, not this string */
  var PY_DRIVER = "import sys, io, builtins, traceback, linecache, types, json\n\n_ENGR_MAX_STEPS = 400\n\n\ndef _engr_fmt_error(e, src):\n    if isinstance(e, SyntaxError):\n        lines = traceback.format_exception_only(type(e), e)\n        return ''.join(lines).rstrip('\\n')\n    frames = [f for f in traceback.extract_tb(e.__traceback__) if f.filename == 'main.py']\n    out = ['Traceback (most recent call last):']\n    for f in frames:\n        out.append('  File \"main.py\", line %d, in %s' % (f.lineno, f.name))\n        if f.line:\n            out.append('    ' + f.line.strip())\n    out.append(''.join(traceback.format_exception_only(type(e), e)).rstrip('\\n'))\n    return '\\n'.join(out)\n\n\ndef _engr_io(src, stdin_text):\n    \"\"\"Register the source for tracebacks; return (buffer, input function).\"\"\"\n    linecache.cache['main.py'] = (len(src), None, src.splitlines(True), 'main.py')\n    buf = io.StringIO()\n    lines = stdin_text.split('\\n') if stdin_text else []\n    if lines and lines[-1] == '':\n        lines.pop()\n    pos = [0]\n\n    def _input(prompt=''):\n        buf.write(str(prompt))\n        if pos[0] >= len(lines):\n            raise EOFError('EOF when reading a line (add another line to the Input box)')\n        s = lines[pos[0]]\n        pos[0] += 1\n        buf.write('\\x01' + s + '\\x02\\n')\n        return s\n    return buf, _input\n\n\ndef _engr_run(src, stdin_text):\n    \"\"\"Run src as main.py. Returns [output, error]. Echoed input is wrapped in \\\\x01...\\\\x02.\"\"\"\n    buf, _input = _engr_io(src, stdin_text)\n    g = {'__name__': '__main__', '__builtins__': builtins}\n    old_out, old_input = sys.stdout, builtins.input\n    sys.stdout = buf\n    builtins.input = _input\n    err = ''\n    try:\n        code = compile(src, 'main.py', 'exec')\n        exec(code, g)\n    except SystemExit:\n        pass\n    except BaseException as e:\n        err = _engr_fmt_error(e, src)\n    finally:\n        sys.stdout = old_out\n        builtins.input = old_input\n    out = buf.getvalue()\n    if len(out) > 200000:\n        out = out[:200000] + '\\n... (output cut off)'\n    return [out, err]\n\n\ndef _engr_fmt(v):\n    if isinstance(v, types.FunctionType):\n        args = v.__code__.co_varnames[:v.__code__.co_argcount]\n        return 'function %s(%s)' % (v.__name__, ', '.join(args))\n    if isinstance(v, types.ModuleType):\n        return 'module %s' % v.__name__\n    if isinstance(v, types.BuiltinFunctionType):\n        return 'built-in function %s' % v.__name__\n    r = repr(v)\n    if len(r) > 60:\n        r = r[:57] + '...'\n    return r\n\n\ndef _engr_vars(frame):\n    co = frame.f_code\n    if co.co_name == '<module>':\n        items = [(k, v) for k, v in frame.f_globals.items()\n                 if not (k.startswith('__') and k.endswith('__')) and not isinstance(v, types.ModuleType)]\n    else:\n        hide = set(co.co_freevars)\n        items = [(k, v) for k, v in frame.f_locals.items() if k not in hide]\n    return [[k, _engr_fmt(v)] for k, v in items]\n\n\nclass _EngrTraceLimit(Exception):\n    pass\n\n\ndef _engr_trace(src, stdin_text):\n    \"\"\"Run src as main.py one line at a time. Returns a JSON string {steps, out}.\"\"\"\n    buf, _input = _engr_io(src, stdin_text)\n    steps = []\n\n    def snap(frame, event, arg):\n        stack = []\n        f = frame\n        while f is not None:\n            if f.f_code.co_filename == 'main.py':\n                stack.append(f)\n            f = f.f_back\n        stack.reverse()\n        frames = []\n        for fr in stack:\n            name = 'Global frame' if fr.f_code.co_name == '<module>' else fr.f_code.co_name\n            frames.append([name, _engr_vars(fr)])\n        step = {'l': frame.f_lineno, 'f': frames, 'o': len(buf.getvalue())}\n        if event == 'return':\n            frames[-1].append(_engr_fmt(arg))\n            step['r'] = 1\n        steps.append(step)\n        if len(steps) >= _ENGR_MAX_STEPS:\n            raise _EngrTraceLimit()\n\n    def tracer(frame, event, arg):\n        if frame.f_code.co_filename != 'main.py':\n            return None\n        if event == 'line':\n            snap(frame, event, arg)\n        elif event == 'return' and frame.f_code.co_name != '<module>':\n            snap(frame, event, arg)\n        return tracer\n\n    g = {'__name__': '__main__', '__builtins__': builtins}\n    old_out, old_input = sys.stdout, builtins.input\n    sys.stdout = buf\n    builtins.input = _input\n    err = ''\n    try:\n        code = compile(src, 'main.py', 'exec')\n        sys.settrace(tracer)\n        try:\n            exec(code, g)\n        finally:\n            sys.settrace(None)\n    except _EngrTraceLimit:\n        err = 'Stopped: the step-through shows at most %d steps. Try a smaller input or fewer repetitions.' % _ENGR_MAX_STEPS\n    except SystemExit:\n        pass\n    except BaseException as e:\n        err = _engr_fmt_error(e, src)\n    finally:\n        sys.stdout = old_out\n        builtins.input = old_input\n    gl = [[k, _engr_fmt(v)] for k, v in g.items()\n          if not (k.startswith('__') and k.endswith('__')) and not isinstance(v, types.ModuleType)]\n    end = {'l': 0, 'f': [['Global frame', gl]] if not err else (steps[-1]['f'] if steps else []),\n           'o': len(buf.getvalue())}\n    if err:\n        end['e'] = err\n    steps.append(end)\n    return json.dumps({'steps': steps, 'out': buf.getvalue()})\n";
  /* PY_DRIVER end */

  var py = { worker: null, ready: false, failed: false, waiting: [], busy: null, timer: null, seq: 0 };

  function pyStart() {
    var src = [
      'var py = null;',
      'var ready = (async function () {',
      '  importScripts(' + JSON.stringify(CFG.pyodide + 'pyodide.js') + ');',
      '  py = await loadPyodide({ indexURL: ' + JSON.stringify(CFG.pyodide) + ' });',
      '  py.runPython(' + JSON.stringify(PY_DRIVER) + ');',
      '})();',
      'ready.then(function () { postMessage({ type: "ready" }); },',
      '           function (e) { postMessage({ type: "fatal", msg: String(e) }); });',
      'onmessage = async function (e) {',
      '  await ready;',
      '  postMessage({ type: "start", id: e.data.id });',
      '  if (e.data.mode === "trace") {',
      '    var t = py.globals.get("_engr_trace")(e.data.src, e.data.stdin);',
      '    postMessage({ type: "done", id: e.data.id, trace: t });',
      '    return;',
      '  }',
      '  var r = py.globals.get("_engr_run")(e.data.src, e.data.stdin);',
      '  var a = r.toJs(); r.destroy();',
      '  postMessage({ type: "done", id: e.data.id, out: a[0], err: a[1] });',
      '};'
    ].join('\n');
    var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    py.worker = new Worker(url);
    py.ready = false;
    py.worker.onmessage = function (e) {
      var d = e.data;
      if (d.type === 'ready') { py.ready = true; pyNext(); }
      else if (d.type === 'fatal') {
        py.failed = true;
        var all = py.waiting.splice(0);
        if (py.busy) all.unshift(py.busy);
        py.busy = null;
        all.forEach(function (j) { j.fail('Python could not be loaded in this browser (' + d.msg + '). Check your internet connection and reload the page.'); });
      } else if (d.type === 'start') {
        clearTimeout(py.timer);
        py.timer = setTimeout(pyTimeout, CFG.timeoutMs);
      } else if (d.type === 'done') {
        clearTimeout(py.timer);
        var j = py.busy;
        py.busy = null;
        if (j) j.done(d.out, d.err, d.trace);
        pyNext();
      }
    };
    py.worker.onerror = function (e) {
      e.preventDefault();
      if (!py.ready) { py.worker.onmessage({ data: { type: 'fatal', msg: e.message || 'load error' } }); }
    };
  }
  function pyTimeout() {
    var j = py.busy;
    py.busy = null;
    py.worker.terminate();
    py.worker = null;
    py.ready = false;
    if (j) j.done('', 'Stopped: the program ran for more than ' + (CFG.timeoutMs / 1000) + ' seconds. Is there an infinite loop?');
    if (py.waiting.length) { pyStart(); }
  }
  function pyNext() {
    if (!py.ready || py.busy || !py.waiting.length) return;
    py.busy = py.waiting.shift();
    py.busy.started();
    py.worker.postMessage({ id: ++py.seq, src: py.busy.src, stdin: py.busy.stdin, mode: py.busy.mode || 'run' });
  }
  function pyRun(job) {
    if (py.failed) { job.fail('Python could not be loaded in this browser. Check your internet connection and reload the page.'); return; }
    py.waiting.push(job);
    if (!py.worker) pyStart();
    else pyNext();
  }

  /* ---------- C++ on Compiler Explorer (only when CFG.cppRun === 'godbolt') ---------- */
  var CPP_ECHO = [
    '',
    '// ---- added by the course page: echo what cin reads, like a terminal does ----',
    '#include <iostream>',
    '#include <streambuf>',
    '#include <string>',
    'namespace engr_page {',
    'class EchoBuf : public std::streambuf {',
    '  std::streambuf* src_; std::string line_;',
    ' protected:',
    '  int underflow() override {',
    '    if (gptr() < egptr()) return traits_type::to_int_type(*gptr());',
    '    line_.clear(); int c;',
    '    while ((c = src_->sbumpc()) != traits_type::eof()) { line_.push_back((char)c); if (c == \'\\n\') break; }',
    '    if (line_.empty()) return traits_type::eof();',
    '    std::string shown = line_; if (shown.back() == \'\\n\') shown.pop_back();',
    '    std::cout << \'\\x01\' << shown << \'\\x02\' << \'\\n\' << std::flush;',
    '    setg(&line_[0], &line_[0], &line_[0] + line_.size());',
    '    return traits_type::to_int_type(*gptr());',
    '  }',
    ' public: explicit EchoBuf(std::streambuf* s) : src_(s) {}',
    '};',
    'struct Init { Init() { static EchoBuf eb(std::cin.rdbuf()); std::cin.rdbuf(&eb); } } init_;',
    '}'
  ].join('\n');

  function cppRemote(src, stdin) {
    var body = {
      source: src + '\n' + CPP_ECHO + '\n',
      compiler: CFG.godboltCompiler,
      lang: 'c++',
      options: {
        userArguments: '-std=c++20 -O0 -Wall -fno-diagnostics-color',
        executeParameters: { args: [], stdin: stdin || '' },
        compilerOptions: { executorRequest: true, skipAsm: true },
        filters: { execute: true },
        tools: [], libraries: []
      },
      allowStoreCodeDebug: false
    };
    return fetch('https://godbolt.org/api/compiler/' + CFG.godboltCompiler + '/compile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      function txt(a) {
        // Compiler Explorer may add terminal color codes; remove them.
        return (a || []).map(function (x) { return String(x.text).replace(/\u001b\[[0-9;]*[A-Za-z]/g, ''); }).join('\n');
      }
      var b = j.buildResult || {};
      var buildMsg = txt(b.stderr).replace(/<source>/g, 'main.cpp');
      if ((b.code && b.code !== 0) || j.didExecute === false) {
        return { out: '', err: buildMsg || txt(j.stderr) || 'The program could not be compiled.', compile: true };
      }
      var out = txt(j.stdout);
      if (out) out += '\n';
      var err = txt(j.stderr);
      if (!err && j.code) err = 'Program exited with code ' + j.code;
      return { out: out, err: err, warn: buildMsg };
    });
  }

  /* ---------- editor (textarea over a highlighted pre) ---------- */
  function makeEditor(code, lang, onChange) {
    var wrap = el('div', 'edw');
    var gut = el('pre', 'gut');
    var box = el('div', 'ed');
    var pre = el('pre', 'hl');
    var ta = el('textarea');
    ta.spellcheck = false;
    ta.setAttribute('autocapitalize', 'off');
    ta.setAttribute('autocomplete', 'off');
    ta.setAttribute('wrap', 'off');
    ta.setAttribute('aria-label', langName(lang) + ' code (editable)');
    ta.value = code;
    box.appendChild(pre);
    box.appendChild(ta);
    wrap.appendChild(gut);
    wrap.appendChild(box);
    function paint() {
      var v = ta.value;
      pre.innerHTML = highlight(v, lang) + '\n';
      gut.textContent = gutter(lineCount(v));
    }
    ta.addEventListener('input', function () { paint(); if (onChange) onChange(); });
    ta.addEventListener('keydown', function (e) {
      var s = ta.selectionStart, t = ta.selectionEnd, v = ta.value;
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        ta.value = v.slice(0, s) + '    ' + v.slice(t);
        ta.selectionStart = ta.selectionEnd = s + 4;
        paint(); if (onChange) onChange();
      } else if (e.key === 'Enter' && !e.shiftKey && !e.ctrlKey && !e.metaKey && s === t) {
        var ls = v.lastIndexOf('\n', s - 1) + 1;
        var ind = /^[ \t]*/.exec(v.slice(ls, s))[0];
        var before = v.slice(ls, s).replace(/\s+$/, '');
        if ((lang === 'py' && /:$/.test(before)) || (lang === 'cpp' && /\{$/.test(before))) ind += '    ';
        e.preventDefault();
        ta.value = v.slice(0, s) + '\n' + ind + v.slice(t);
        ta.selectionStart = ta.selectionEnd = s + 1 + ind.length;
        paint(); if (onChange) onChange();
      }
    });
    paint();
    return {
      node: wrap,
      get: function () { return ta.value; },
      set: function (v) { ta.value = v; paint(); },
      focus: function () { ta.focus(); }
    };
  }

  /* ---------- runnable cells ---------- */
  function initCell(cell) {
    var lang = cell.getAttribute('data-lang');
    var srcEl = cell.querySelector('pre.src');
    var code0 = srcEl.textContent.replace(/\n$/, '');
    var inEl = cell.querySelector('textarea.stdin');
    var stdin0 = inEl ? inEl.value : '';
    var outEl = cell.querySelector('pre.out');
    var out0 = outEl.innerHTML;
    var outLabel = cell.querySelector('.io-label.o');
    var label0 = outLabel ? outLabel.textContent : 'Output';
    var title = cell.getAttribute('data-title') || '';
    var altEl = cell.querySelector('script.alts');
    var alts = altEl ? JSON.parse(altEl.textContent) : {};
    function norm(s) {
      var a = s.split('\n').map(function (x) { return x.trim(); });
      while (a.length && a[a.length - 1] === '') a.pop();
      return a.join('\n') + '\n';
    }
    alts[norm(stdin0)] = out0;

    var head = el('div', 'cell-head');
    head.appendChild(el('span', 'cell-lang', langName(lang)));
    if (title) head.appendChild(el('span', 'cell-title', esc(title)));
    var bar = el('span', 'cell-btns');
    var run = btn('&#9654; Run', 'run', 'Run this code (Ctrl+Enter)');
    var reset = btn('Reset', 'reset', 'Put back the original code, input and output');
    var copy = btn('Copy', 'copy', 'Copy the code');
    bar.appendChild(run); bar.appendChild(reset); bar.appendChild(copy);
    head.appendChild(bar);
    var status = el('div', 'cell-status');
    status.setAttribute('aria-live', 'polite');

    // The visible output belongs to the last completed run, even if the editor
    // has since changed or a newer run has failed.
    var shownCode = code0, shownInput = stdin0, runId = 0;
    function markEdited() {
      if (run.disabled) return;
      outEl.classList.toggle('stale', changed());
      status.textContent = changed() ? 'Run to update the output.' : '';
    }
    var ed = makeEditor(code0, lang, markEdited);
    if (inEl) inEl.addEventListener('input', markEdited);
    srcEl.parentNode.replaceChild(ed.node, srcEl);
    cell.insertBefore(head, cell.firstChild);
    if (lang === 'cpp' && CFG.cppRun === 'godbolt') {
      var privacy = el('p', 'run-info', 'The supplied examples use saved output. Running edited C++ or a new input sends the code and input to <a href="https://godbolt.org/" target="_blank" rel="noopener noreferrer">Compiler Explorer</a>. Use sample data only.');
      cell.insertBefore(privacy, head);
    }
    if (inEl && altEl) {
      var tr = el('div', 'tries', '<span class="ex-try">Try these inputs:</span> ');
      Object.keys(alts).forEach(function (k) {
        var b = btn(esc(k.replace(/\n$/, '').split('\n').join(', ')), 'chip');
        b.addEventListener('click', function () { inEl.value = k.replace(/\n$/, ''); doRun(); });
        tr.appendChild(b);
      });
      inEl.parentNode.appendChild(tr);
    }
    cell.appendChild(status);
    cell.classList.add('live');

    function show(out, err, isCompile) {
      outEl.innerHTML = renderOut(out, err, isCompile ? 'Compiler error:' : '');
      if (outLabel) outLabel.textContent = 'Output';
    }
    function changed() {
      return ed.get() !== shownCode || (inEl ? inEl.value : '') !== shownInput;
    }
    function doRun() {
      if (run.disabled) return;
      var id = ++runId, code = ed.get(), input = inEl ? inEl.value : '', stdin = input;
      function completed() {
        shownCode = code;
        shownInput = input;
        run.disabled = false;
        markEdited();
      }
      function failed(msg) {
        if (id !== runId) return;
        run.disabled = false;
        outEl.classList.toggle('stale', changed());
        status.textContent = msg;
      }
      if (stdin && !/\n$/.test(stdin)) stdin += '\n';
      if (lang === 'py') {
        run.disabled = true;
        status.textContent = py.ready ? 'Running\u2026' : 'Starting Python in your browser (the first run downloads about 10 MB)\u2026';
        outEl.classList.add('stale');
        pyRun({
          src: code, stdin: stdin,
          started: function () { if (id === runId) status.textContent = 'Running\u2026'; },
          done: function (o, e) {
            if (id !== runId) return;
            show(o, e);
            completed();
            if (!changed()) status.textContent = 'Ran in your browser with Python ' + CFG.pyVersion + '.';
          },
          fail: failed
        });
        return;
      }
      var key = norm(inEl ? inEl.value : '');
      if (ed.get() === code0 && alts[key] != null) {
        completed();
        outEl.innerHTML = alts[key];
        if (outLabel) outLabel.textContent = 'Output';
        status.textContent = 'Saved output for this example' + (inEl ? ' and input' : '') + '.' +
          (CFG.cppRun ? ' Change the code or the input and press Run to compile and run your version.' : ' To run your own changes, copy the code into your C++ compiler.');
        return;
      }
      if (CFG.cppRun === 'godbolt') {
        run.disabled = true;
        status.textContent = 'Compiling and running on Compiler Explorer (godbolt.org)\u2026';
        outEl.classList.add('stale');
        cppRemote(code, stdin).then(function (r) {
          if (id !== runId) return;
          show(r.out, r.err, r.compile);
          if (r.warn) outEl.innerHTML += '\n<span class="warn">Compiler warnings:\n' + esc(r.warn) + '</span>';
          completed();
          if (changed()) return;
          status.textContent = r.compile ? 'Compiled with g++ (C++20) on Compiler Explorer (godbolt.org): the compiler found errors, so the program did not run.'
            : 'Compiled with g++ (C++20) and run on Compiler Explorer (godbolt.org).';
        }, function (e) {
          failed('Could not reach Compiler Explorer (' + e.message + '). Try again in a moment, or copy the code into your own C++ compiler.');
        });
        return;
      }
      if (ed.get() === code0) {
        status.textContent = 'Saved output exists only for the inputs listed above. To try other inputs, use Copy and run the code in your C++ compiler (for example, in VS Code).';
      } else {
        status.textContent = 'Edited C++ code cannot run on this page. Use Copy and paste it into your C++ compiler (for example, in VS Code), or press Reset.';
      }
    }
    run.addEventListener('click', doRun);
    cell.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); doRun(); }
    });
    reset.addEventListener('click', function () {
      ++runId;
      run.disabled = false;
      shownCode = code0;
      shownInput = stdin0;
      ed.set(code0);
      if (inEl) inEl.value = stdin0;
      outEl.innerHTML = out0;
      if (outLabel) outLabel.textContent = label0;
      outEl.classList.remove('stale');
      status.textContent = '';
    });
    copy.addEventListener('click', function () {
      var t = ed.get();
      var ok = function () { status.textContent = 'Code copied.'; };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(ok, function () { status.textContent = 'Select the code and copy it with Ctrl+C.'; });
      } else {
        status.textContent = 'Select the code and copy it with Ctrl+C.';
      }
    });
  }

  /* ---------- static highlighted code ---------- */
  function initStatic(pre) {
    var lang = pre.getAttribute('data-lang');
    var code = pre.textContent.replace(/\n$/, '');
    if (pre.hasAttribute('data-ln')) {
      var w = el('div', 'edw ro');
      var g = el('pre', 'gut', gutter(lineCount(code)));
      var p = el('pre', 'hl', highlight(code, lang));
      w.appendChild(g); w.appendChild(p);
      pre.parentNode.replaceChild(w, pre);
    } else {
      pre.innerHTML = highlight(code, lang);
      pre.classList.add('hl');
    }
  }

  /* ---------- step-through traces ---------- */
  function buildTraceView(body, lang, code, data) {
    var steps = data.steps, out = data.out;
    var n = steps.length, k = 0;
    var nl = lineCount(code);
    var main = el('div', 'tr-main');
    var codeBox = el('div', 'tr-code');
    var w = el('div', 'edw ro');
    var g = el('pre', 'gut');
    var p = el('pre', 'hl', highlight(code, lang));
    var marks = [];
    for (var i = 1; i <= nl; i++) marks.push('<span class="mk" data-l="' + i + '"> </span>' + i);
    g.innerHTML = marks.join('\n');
    var bars = el('div', 'bars');
    var cur = el('div', 'bar cur'), prev = el('div', 'bar prev');
    bars.appendChild(prev); bars.appendChild(cur);
    var pw = el('div', 'ed');
    pw.appendChild(bars); pw.appendChild(p);
    w.appendChild(g); w.appendChild(pw);
    codeBox.appendChild(w);
    codeBox.appendChild(el('div', 'tr-legend', '<span class="lg cur"></span> next line to run &nbsp; <span class="lg prev"></span> line that just ran'));
    var mem = el('div', 'tr-mem');
    main.appendChild(codeBox); main.appendChild(mem);

    var ctl = el('div', 'tr-ctl');
    var bFirst = btn('&#9198;', 'nav', 'First step'), bBack = btn('&#9664; Back', 'nav', 'Previous step (left arrow)');
    var bNext = btn('Next &#9654;', 'nav next', 'Next step (right arrow)'), bLast = btn('&#9197;', 'nav', 'Last step');
    var range = el('input');
    range.type = 'range'; range.min = 0; range.max = n - 1; range.value = 0;
    range.setAttribute('aria-label', 'Step');
    var cnt = el('span', 'tr-cnt');
    [bFirst, bBack, bNext, bLast].forEach(function (b) { ctl.appendChild(b); });
    ctl.appendChild(range); ctl.appendChild(cnt);
    var msg = el('div', 'tr-msg');
    msg.setAttribute('aria-live', 'polite');
    var ob = el('div', 'tr-out');
    ob.appendChild(el('div', 'io-label', 'Output'));
    var op = el('pre', 'out');
    ob.appendChild(op);
    body.appendChild(main); body.appendChild(ctl); body.appendChild(msg); body.appendChild(ob);

    function lh() { return parseFloat(getComputedStyle(p).lineHeight) || 18; }
    function placeBar(bar, line) {
      if (!line) { bar.style.display = 'none'; return; }
      var cs = getComputedStyle(p);
      bar.style.display = 'block';
      bar.style.top = (parseFloat(cs.paddingTop) + (line - 1) * lh()) + 'px';
      bar.style.height = lh() + 'px';
    }
    function varsOf(st) {
      var m = {};
      st.f.forEach(function (fr, i) { fr[1].forEach(function (v) { m[i + ':' + fr[0] + ':' + v[0]] = v[1]; }); });
      return m;
    }
    function render() {
      var st = steps[k], ps = k > 0 ? steps[k - 1] : null;
      var line = st.l, pline = ps && ps.l && !ps.r ? ps.l : 0;
      if (st.r) pline = 0;
      placeBar(cur, line);
      placeBar(prev, pline && pline !== line ? pline : 0);
      cur.classList.toggle('ret', !!st.r);
      var mks = g.querySelectorAll('.mk');
      for (var j = 0; j < mks.length; j++) {
        var L = +mks[j].getAttribute('data-l');
        mks[j].textContent = L === line ? '➤' : (L === pline && pline !== line ? '→' : ' ');
        mks[j].className = 'mk' + (L === line ? ' on' : (L === pline ? ' was' : ''));
      }
      var pv = ps ? varsOf(ps) : {};
      var h = '';
      if (!st.f.length) h = '<div class="fr-none">(no frames: the program has finished)</div>';
      st.f.forEach(function (fr, i) {
        var top = i === st.f.length - 1 && st.l;
        h += '<div class="fr' + (top ? ' top' : '') + '"><div class="fr-name">' + esc(fr[0]) + '</div><table>';
        if (!fr[1].length && fr.length < 3) h += '<tr><td class="fr-empty" colspan="2">(no variables yet)</td></tr>';
        fr[1].forEach(function (v) {
          var key = i + ':' + fr[0] + ':' + v[0];
          var ch = ps && pv[key] !== v[1];
          h += '<tr' + (ch ? ' class="ch"' : '') + '><td class="vn">' + esc(v[0]) + '</td><td class="vv">' + esc(v[1]) + '</td></tr>';
        });
        if (fr.length > 2) h += '<tr class="rv"><td class="vn">Return value</td><td class="vv">' + esc(fr[2]) + '</td></tr>';
        h += '</table></div>';
      });
      mem.innerHTML = '<div class="io-label">' + (lang === 'py' ? 'Frames' : 'Stack') + '</div>' + h;
      var o = out.slice(0, st.o);
      op.innerHTML = o ? renderOut(o, '') : '<span class="none">(nothing printed yet)</span>';
      if (st.e) op.innerHTML = renderOut(o, st.e);
      var t;
      if (st.e) t = 'The program stopped with an error.';
      else if (!st.l) t = 'The program has finished.';
      else if (st.r) {
        var fr = st.f[st.f.length - 1];
        t = fr[0] + ' returns ' + fr[2] + (fr[2] === 'None' ? ' (it has no return statement with a value).' : '.');
      } else {
        t = 'Line ' + st.l + ' runs next.';
        if (ps && ps.f.length < st.f.length) t = st.f[st.f.length - 1][0] + ' is called. ' + t;
      }
      msg.textContent = t;
      cnt.textContent = 'Step ' + (k + 1) + ' of ' + n;
      range.value = k;
      bFirst.disabled = bBack.disabled = k === 0;
      bNext.disabled = bLast.disabled = k === n - 1;
    }
    function go(j) { k = Math.max(0, Math.min(n - 1, j)); render(); }
    bFirst.addEventListener('click', function () { go(0); });
    bBack.addEventListener('click', function () { go(k - 1); });
    bNext.addEventListener('click', function () { go(k + 1); });
    bLast.addEventListener('click', function () { go(n - 1); });
    range.addEventListener('input', function () { go(+range.value); });
    render();
    return { go: function (d) { go(k + d); }, render: render };
  }

  function initTrace(box) {
    var lang = box.getAttribute('data-lang');
    var code0 = box.querySelector('pre.src').textContent.replace(/\n$/, '');
    var data0 = JSON.parse(box.querySelector('script[type="application/json"]').textContent);
    var stdin0 = box.getAttribute('data-stdin') || '';
    var title = box.getAttribute('data-title') || 'Step through the code';

    box.innerHTML = '';
    var head = el('div', 'cell-head');
    head.appendChild(el('span', 'cell-lang', langName(lang)));
    head.appendChild(el('span', 'cell-title', esc(title)));
    var bar = el('span', 'cell-btns');
    head.appendChild(bar);
    var body = el('div', 'tr-body');
    box.appendChild(head); box.appendChild(body);
    box.classList.add('live');
    box.tabIndex = -1;

    var cur = { code: code0, data: data0, stdin: stdin0 };
    var view = null;
    function show(state) {
      cur = state;
      body.innerHTML = '';
      view = buildTraceView(body, lang, state.code, state.data);
    }
    show(cur);
    box.addEventListener('keydown', function (e) {
      if (!view || e.target.tagName === 'TEXTAREA' || (e.target.tagName === 'INPUT' && e.target.type !== 'range')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); view.go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); view.go(-1); }
    });
    window.addEventListener('resize', function () { if (view) view.render(); });
    if (lang !== 'py') return;

    var bEdit = btn('&#9998; Edit and step through', 'edit', 'Change the code or its input, then step through your version');
    var bReset = btn('Reset', 'reset', 'Put back the original code');
    bReset.hidden = true;
    bar.appendChild(bEdit); bar.appendChild(bReset);
    bReset.addEventListener('click', function () {
      show({ code: code0, data: data0, stdin: stdin0 });
      bReset.hidden = true; bEdit.hidden = false;
    });
    bEdit.addEventListener('click', function () {
      bEdit.hidden = true; bReset.hidden = true;
      view = null;
      body.innerHTML = '';
      var wrap = el('div', 'tr-edit');
      var ed = makeEditor(cur.code, 'py');
      wrap.appendChild(ed.node);
      body.appendChild(wrap);
      var inEl = null;
      if (cur.stdin || /\binput\s*\(/.test(cur.code)) {
        var io = el('div', 'io-in');
        io.appendChild(el('div', 'io-label', 'Input (one value per line, as if typed at the keyboard)'));
        inEl = el('textarea', 'stdin');
        inEl.rows = Math.max(2, Math.min(6, cur.stdin.split('\n').length));
        inEl.spellcheck = false;
        inEl.setAttribute('aria-label', 'Program input');
        inEl.value = cur.stdin.replace(/\n$/, '');
        io.appendChild(inEl);
        body.appendChild(io);
      }
      var row = el('div', 'tr-ctl');
      var go = btn('&#9654; Step through', 'run', 'Run the code one line at a time');
      var cancel = btn('Cancel', 'nav');
      row.appendChild(go); row.appendChild(cancel);
      var st = el('span', 'tr-cnt');
      st.setAttribute('aria-live', 'polite');
      row.appendChild(st);
      body.appendChild(row);
      ed.focus();
      cancel.addEventListener('click', function () {
        show(cur);
        bEdit.hidden = false; bReset.hidden = cur.code === code0 && cur.stdin === stdin0;
      });
      go.addEventListener('click', function () {
        var code = ed.get().replace(/\s+$/, ''), stdin = inEl ? inEl.value : '';
        if (stdin && !/\n$/.test(stdin)) stdin += '\n';
        go.disabled = true;
        st.textContent = py.ready ? 'Running…' : 'Starting Python in your browser (the first run downloads about 10 MB)…';
        pyRun({
          src: code, stdin: stdin, mode: 'trace',
          started: function () { st.textContent = 'Running…'; },
          done: function (o, e, t) {
            if (!body.contains(go)) return;
            go.disabled = false;
            var data;
            if (t) data = JSON.parse(t);
            else data = { steps: [{ l: 0, f: [], o: 0, e: e || 'The program could not be traced.' }], out: o || '' };
            show({ code: code, data: data, stdin: stdin });
            bEdit.hidden = false;
            bReset.hidden = code === code0 && stdin === stdin0;
          },
          fail: function (m) { go.disabled = false; st.textContent = m; }
        });
      });
    });
  }

  /* ---------- quick checks ---------- */
  function initQuiz(q) {
    var items = Array.prototype.slice.call(q.querySelectorAll('ol.qo > li'));
    var ex = q.querySelector('.qe');
    var fb = el('p', 'qfb');
    var show = btn('Show the answer', 'qshow');
    var retry = btn('Try again', 'qretry');
    retry.hidden = true;
    fb.setAttribute('aria-live', 'polite');
    q.insertBefore(fb, ex);
    function finish(correct) {
      fb.textContent = correct ? 'Correct.' : 'The correct answer is marked above.';
      fb.className = correct ? 'qfb right' : 'qfb';
      q.classList.add('done');
      retry.hidden = false;
      items.forEach(function (li) {
        if (li.hasAttribute('data-ok')) li.classList.add('right');
        li.querySelector('.qopt').disabled = true;
      });
      retry.focus({ preventScroll: true });
    }
    items.forEach(function (li) {
      var b = btn(li.innerHTML, 'qopt');
      li.innerHTML = '';
      li.appendChild(b);
      b.addEventListener('click', function () {
        if (li.hasAttribute('data-ok')) {
          finish(true);
        } else {
          li.classList.add('wrong');
          fb.innerHTML = '<b>Not quite.</b> Try another answer.';
          fb.className = 'qfb wrong';
        }
      });
    });
    show.addEventListener('click', function () { finish(false); });
    retry.addEventListener('click', function () {
      q.classList.remove('done');
      items.forEach(function (li) {
        li.classList.remove('right', 'wrong');
        li.querySelector('.qopt').disabled = false;
      });
      fb.textContent = '';
      fb.className = 'qfb';
      retry.hidden = true;
      items[0].querySelector('.qopt').focus();
    });
    q.appendChild(show);
    q.appendChild(retry);
    q.classList.add('live');
  }

  /* ---------- toggle all hints and solutions ---------- */
  function initToggle(b) {
    b.addEventListener('click', function () {
      var t = document.getElementById(b.getAttribute('data-target'));
      var open = b.getAttribute('aria-pressed') !== 'true';
      Array.prototype.forEach.call(t.querySelectorAll('.exr > details'), function (d) { d.open = open; });
      b.setAttribute('aria-pressed', open ? 'true' : 'false');
      b.textContent = open ? 'Hide all hints and solutions' : 'Show all hints and solutions';
    });
  }

  /* ---------- put the steps in order ---------- */
  function initOrder(box) {
    var ol = box.querySelector('ol');
    var items = Array.prototype.slice.call(ol.children);
    items.forEach(function (li, i) { li.setAttribute('data-i', i); });
    var seed = +(box.getAttribute('data-seed') || 7);
    function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    function shuffle() {
      var order = items.slice();
      if (order.length < 2) return order;
      for (var i = order.length - 1; i > 0; i--) {
        var j = Math.floor(rnd() * (i + 1));
        var t = order[i]; order[i] = order[j]; order[j] = t;
      }
      // Rotate past the current arrangement and, if possible, the solution.
      while (order.every(function (li, i) { return li === ol.children[i]; }) ||
             (order.length > 2 && order.every(function (li, i) { return li === items[i]; }))) {
        order.push(order.shift());
      }
      return order;
    }
    function build(list) {
      ol.innerHTML = '';
      list.forEach(function (li) {
        li.classList.remove('right', 'wrong');
        if (!li.querySelector('.mv')) {
          var span = el('span', 'mv');
          var up = btn('&#9650;', 'up', 'Move up'), dn = btn('&#9660;', 'dn', 'Move down');
          span.appendChild(up); span.appendChild(dn);
          li.insertBefore(span, li.firstChild);
          up.addEventListener('click', function () { move(li, -1); });
          dn.addEventListener('click', function () { move(li, 1); });
        }
        ol.appendChild(li);
      });
    }
    function move(li, d) {
      var list = Array.prototype.slice.call(ol.children);
      var i = list.indexOf(li), j = i + d;
      if (j < 0 || j >= list.length) return;
      list.splice(i, 1); list.splice(j, 0, li);
      build(list);
      li.querySelector(d < 0 ? '.up' : '.dn').focus();
      res.textContent = '';
    }
    build(shuffle());
    var row = el('p', 'ord-ctl');
    var check = btn('Check the order', 'chk'), again = btn('Shuffle again', 'shf');
    var res = el('span', 'ord-res');
    res.setAttribute('aria-live', 'polite');
    row.appendChild(check); row.appendChild(again); row.appendChild(res);
    box.appendChild(row);
    check.addEventListener('click', function () {
      var list = Array.prototype.slice.call(ol.children), good = 0;
      list.forEach(function (li, i) {
        var ok = +li.getAttribute('data-i') === i;
        li.classList.toggle('right', ok); li.classList.toggle('wrong', !ok);
        if (ok) good++;
      });
      res.textContent = good === list.length ? 'All steps are in the right order.' : good + ' of ' + list.length + ' steps are in the right place.';
    });
    again.addEventListener('click', function () { build(shuffle()); res.textContent = ''; });
    box.classList.add('live');
  }

  /* ---------- variable name checker ---------- */
  var PYKW = KW.py.split(' ');
  var CPPKW = (KW.cpp + ' and_eq bitand bitor compl concept consteval constinit co_await co_return co_yield export import module not_eq or_eq requires thread_local xor xor_eq char8_t char16_t char32_t wchar_t dynamic_cast reinterpret_cast register typeid static_assert').split(' ');
  var PYBI = 'print input int float str bool len type range abs round min max sum list dict set tuple id max min open format sorted'.split(' ');
  function checkName(s, lang) {
    var res = [];
    if (!s) return { ok: null, notes: ['Type a name to check it.'] };
    var ok = true;
    if (/\s/.test(s)) { ok = false; res.push('A name cannot contain spaces. Join the words with an underscore: <code>' + esc(s.trim().replace(/\s+/g, '_')) + '</code>.'); }
    if (/^[0-9]/.test(s)) { ok = false; res.push('A name cannot start with a digit.'); }
    var bad = s.replace(/[A-Za-z0-9_\s]/g, '');
    if (bad) { ok = false; res.push('These characters are not allowed in a name: <code>' + esc(bad.split('').filter(function (c, i, a) { return a.indexOf(c) === i; }).join(' ')) + '</code>. Use only letters, digits and underscores.'); }
    var kws = lang === 'py' ? PYKW : CPPKW;
    if (kws.indexOf(s) >= 0) { ok = false; res.push('<code>' + esc(s) + '</code> is a reserved keyword of ' + langName(lang) + ', so it cannot be a variable name.'); }
    if (!ok) return { ok: false, notes: res };
    var style = [];
    if (lang === 'py' && PYBI.indexOf(s) >= 0) style.push('<code>' + s + '</code> is the name of a built-in function. It is allowed, but it hides the built-in: after <code>' + s + ' = 5</code>, calling <code>' + s + '()</code> fails.');
    if (lang === 'cpp' && ['cout', 'cin', 'endl', 'string', 'main', 'std'].indexOf(s) >= 0) style.push('<code>' + s + '</code> already has a meaning in most C++ programs; reusing it is confusing and can cause errors.');
    if (/^__.*__$/.test(s)) style.push('Names with double underscores on both sides are reserved for special uses.');
    else if (lang === 'cpp' && (/^_[A-Z]/.test(s) || /__/.test(s))) style.push('In C++, names with a double underscore or an underscore followed by a capital letter are reserved for the compiler and the standard library.');
    if (['l', 'O', 'I'].indexOf(s) >= 0) style.push('Avoid <code>l</code>, <code>O</code> and <code>I</code> as one-letter names: in some fonts they look like <code>1</code> and <code>0</code>.');
    else if (s.length === 1) style.push('One-letter names are fine for short math or loop counters, but a descriptive name makes a program easier to read.');
    if (/^[A-Z][A-Z0-9_]*$/.test(s) && s.length > 1) style.push('All capital letters: by convention this name is a <b>constant</b>, a value that does not change.');
    else if (/[A-Z]/.test(s)) {
      var snake = s.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
      if (lang === 'py') style.push('PEP 8 writes variable names in lowercase with underscores (snake_case): <code>' + esc(snake) + '</code>.');
      else style.push('This works. The course style writes variables in snake_case, as in Python: <code>' + esc(snake) + '</code>.');
    } else if (s.length > 1) style.push('Lowercase with underscores (snake_case): the recommended style for variable names.');
    return { ok: true, notes: style };
  }
  function initNameCheck(box) {
    var lang = box.getAttribute('data-lang');
    var row = el('p', 'nc-row');
    var lab = el('label', '', 'Name: ');
    var inp = el('input');
    inp.type = 'text'; inp.value = box.getAttribute('data-start') || 'final grade';
    inp.setAttribute('autocapitalize', 'off'); inp.spellcheck = false;
    lab.appendChild(inp); row.appendChild(lab);
    var ex = el('span', 'nc-ex');
    (box.getAttribute('data-examples') || '').split(',').forEach(function (s) {
      if (!s) return;
      var b = btn(esc(s), 'chip');
      b.addEventListener('click', function () { inp.value = s; upd(); });
      ex.appendChild(b);
    });
    row.appendChild(ex);
    var res = el('div', 'nc-res');
    res.setAttribute('aria-live', 'polite');
    box.appendChild(row); box.appendChild(res);
    function upd() {
      var r = checkName(inp.value, lang);
      var head = r.ok === null ? '' : r.ok ? '<p class="ok">&#10004; <b>Valid name</b> in ' + langName(lang) + '.</p>' : '<p class="bad">&#10008; <b>Not a valid name</b> in ' + langName(lang) + '.</p>';
      res.innerHTML = head + (r.notes.length ? '<ul>' + r.notes.map(function (n) { return '<li>' + n + '</li>'; }).join('') + '</ul>' : '');
    }
    inp.addEventListener('input', upd);
    upd();
    box.classList.add('live');
  }

  /* ---------- string index explorer ---------- */
  function initStrX(box) {
    var lang = box.getAttribute('data-lang');
    var vname = box.getAttribute('data-var') || 'city';
    var row = el('p', 'nc-row');
    var lab = el('label', '', esc(vname) + ' = "');
    var inp = el('input');
    inp.type = 'text'; inp.value = box.getAttribute('data-start') || 'Corvallis'; inp.spellcheck = false;
    lab.appendChild(inp);
    lab.appendChild(document.createTextNode('"'));
    row.appendChild(lab);
    var ilab = el('label', 'sx-il', 'Index: ');
    var iin = el('input');
    iin.type = 'number'; iin.value = 4; iin.className = 'sx-idx';
    ilab.appendChild(iin);
    row.appendChild(ilab);
    var grid = el('div', 'sx-grid');
    var res = el('div', 'sx-res');
    res.setAttribute('aria-live', 'polite');
    box.appendChild(row); box.appendChild(grid); box.appendChild(res);
    function chr(c) { return lang === 'py' ? "'" + c.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'" : "'" + c.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"; }
    function draw() {
      var s = Array.from(inp.value), n = s.length, i = iin.valueAsNumber;
      if (lang === 'cpp' && /[^\x00-\x7f]/.test(inp.value)) {
        grid.textContent = '';
        res.textContent = 'Use ASCII characters here. A UTF-8 character can occupy several bytes in a C++ string.';
        return;
      }
      var h = '<table><tr class="ix"><th>index</th>';
      for (var j = 0; j < n; j++) h += '<td' + (j === i || (lang === 'py' && i < 0 && j === n + i) ? ' class="on"' : '') + '><button type="button" data-i="' + j + '">' + j + '</button></td>';
      h += '</tr><tr class="ch"><th>character</th>';
      for (j = 0; j < n; j++) h += '<td' + (j === i || (lang === 'py' && i < 0 && j === n + i) ? ' class="on"' : '') + '>' + (s[j] === ' ' ? '&#9251;' : esc(s[j])) + '</td>';
      h += '</tr>';
      if (lang === 'py') {
        h += '<tr class="ix neg"><th>negative index</th>';
        for (j = 0; j < n; j++) h += '<td' + (j === n + i && i < 0 ? ' class="on"' : '') + '><button type="button" data-i="' + (j - n) + '">' + (j - n) + '</button></td>';
        h += '</tr>';
      }
      h += '</table>';
      grid.innerHTML = h;
      Array.prototype.forEach.call(grid.querySelectorAll('button'), function (b) {
        b.addEventListener('click', function () { iin.value = b.getAttribute('data-i'); draw(); });
      });
      var lenExpr = lang === 'py' ? 'len(' + vname + ')' : vname + '.length()';
      var r = '<p><code>' + lenExpr + '</code> is ' + n + ', so the indices go from 0 to ' + (n - 1) + (lang === 'py' && n ? ' (or from ' + (-n) + ' to -1, counting from the end)' : '') + '.</p>';
      if (!n) r = '<p>The string is empty. Its length is 0.</p>';
      if (!Number.isInteger(i)) { res.innerHTML = r + '<p>Enter a whole number for the index.</p>'; return; }
      var expr = vname + '[' + i + ']';
      if (lang === 'py') {
        if (i >= -n && i < n) r += '<p><code>' + expr + '</code> is <code>' + esc(chr(s[(i + n) % n])) + '</code>' + (i < 0 ? ', the same as <code>' + vname + '[' + (n + i) + ']</code>' : '') + '.</p>';
        else r += '<p><code>' + expr + '</code> stops the program with <code class="e">IndexError: string index out of range</code>.</p>';
      } else {
        if (i >= 0 && i < n) r += '<p><code>' + expr + '</code> and <code>' + vname + '.at(' + i + ')</code> are both the char <code>' + esc(chr(s[i])) + '</code>.</p>';
        else {
          r += '<p>' + (i === n
            ? 'Reading <code>' + expr + '</code> gives the terminating null character <code>\\0</code>.'
            : 'Reading <code>' + expr + '</code> has undefined behavior in C++20.') +
            ' <code>' + vname + '.at(' + i + ')</code> throws <code>std::out_of_range</code>. If the exception is uncaught, the program terminates.</p>';
        }
      }
      res.innerHTML = r;
    }
    inp.addEventListener('input', draw);
    iin.addEventListener('input', draw);
    draw();
    box.classList.add('live');
  }

  /* ---------- expression stepper ---------- */
  function ExprError(msg) { this.message = msg; }
  function tokenize(s, lang) {
    var toks = [], i = 0, m;
    while (i < s.length) {
      var c = s[i];
      if (/\s/.test(c)) { i++; continue; }
      if ((m = /^(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?/.exec(s.slice(i)))) {
        var txt = m[0], isF = /[.eE]/.test(txt);
        toks.push({ t: 'num', txt: txt, f: isF });
        i += txt.length; continue;
      }
      if (lang === 'cpp' && s.slice(i, i + 2) === '//') throw new ExprError('In C++, // starts a comment, so everything after it is ignored. C++ has no floor division operator: dividing two ints already drops the fraction.');
      if (lang === 'cpp' && s.slice(i, i + 2) === '**') throw new ExprError('C++ has no ** operator. Use pow(x, y) from <cmath> instead.');
      if (lang === 'cpp' && (s.slice(i, i + 2) === '--' || s.slice(i, i + 2) === '++')) throw new ExprError('In C++, ' + s.slice(i, i + 2) + ' is the ' + (s[i] === '-' ? 'decrement' : 'increment') + ' operator, which works only on variables. To use two signs in a row, put a space or parentheses between them: - (-10).');
      var two = s.slice(i, i + 2);
      if (lang === 'py' && (two === '**' || two === '//')) { toks.push({ t: 'op', v: two }); i += 2; continue; }
      if ('+-*/%()'.indexOf(c) >= 0) { toks.push({ t: c === '(' || c === ')' ? c : 'op', v: c }); i++; continue; }
      if (/[A-Za-z_]/.test(c)) throw new ExprError('Use numbers only here (no variable names).');
      throw new ExprError('Unexpected character: ' + c);
    }
    return toks;
  }
  function parse(toks, lang) {
    var p = 0;
    function peek() { return toks[p]; }
    function isOp(v) { var t = toks[p]; return t && t.t === 'op' && t.v === v; }
    function atom() {
      var t = toks[p];
      if (!t) throw new ExprError('The expression ends too early.');
      if (t.t === 'num') { p++; return { k: 'num', txt: t.txt, f: t.f }; }
      if (t.t === '(') {
        p++;
        var e = expr();
        if (!toks[p] || toks[p].t !== ')') throw new ExprError('A closing parenthesis ) is missing.');
        p++;
        return { k: 'par', e: e };
      }
      throw new ExprError('Unexpected ' + (t.v || t.t) + '.');
    }
    function power() {
      var a = atom();
      if (lang === 'py' && isOp('**')) { p++; var b = unary(); return { k: 'bin', op: '**', a: a, b: b }; }
      return a;
    }
    function unary() {
      if (isOp('-') || isOp('+')) { var op = toks[p].v; p++; return { k: 'un', op: op, a: unary() }; }
      return lang === 'py' ? power() : atom();
    }
    function term() {
      var a = unary();
      while (isOp('*') || isOp('/') || isOp('//') || isOp('%')) { var op = toks[p].v; p++; a = { k: 'bin', op: op, a: a, b: unary() }; }
      return a;
    }
    function expr() {
      var a = term();
      while (isOp('+') || isOp('-')) { var op = toks[p].v; p++; a = { k: 'bin', op: op, a: a, b: term() }; }
      return a;
    }
    var e = expr();
    if (p < toks.length) throw new ExprError(toks[p].t === ')' ? 'There is an extra closing parenthesis ).' : 'Unexpected ' + (toks[p].v || toks[p].txt || toks[p].t) + '.');
    return e;
  }
  /* values: {f: isFloat, v: BigInt (int, Python) | Number} */
  function pyFloatStr(x) {
    if (!isFinite(x)) return isNaN(x) ? 'nan' : (x > 0 ? 'inf' : '-inf');
    if (Object.is(x, -0)) return '-0.0';
    if (Number.isInteger(x) && Math.abs(x) < 1e16) return x.toFixed(1);
    var s = String(x);
    return s.replace(/e([+-])(\d)$/, 'e$10$2');
  }
  function valStr(v, lang) {
    if (!v.f) return String(v.v);
    if (lang === 'py') return pyFloatStr(v.v);
    if (!isFinite(v.v)) return isNaN(v.v) ? 'nan' : (v.v > 0 ? 'inf' : '-inf');
    if (Object.is(v.v, -0)) return '-0.0';
    if (Number.isInteger(v.v) && Math.abs(v.v) < 1e16) return v.v.toFixed(1);
    return String(v.v);
  }
  function lit(node, lang) {
    if (node.f) return { f: true, v: parseFloat(node.txt) };
    return { f: false, v: lang === 'py' ? BigInt(node.txt) : parseInt(node.txt, 10) };
  }
  function toNum(v) { return typeof v.v === 'bigint' ? Number(v.v) : v.v; }
  function applyOp(op, a, b, lang) {
    var anyF = a.f || b.f;
    if (lang === 'py') {
      if (!anyF) {
        var x = a.v, y = b.v;
        if (op === '+') return { f: false, v: x + y };
        if (op === '-') return { f: false, v: x - y };
        if (op === '*') return { f: false, v: x * y };
        if (op === '/') { if (y === 0n) throw new ExprError('ZeroDivisionError: division by zero'); return { f: true, v: Number(x) / Number(y) }; }
        if (op === '//' || op === '%') {
          if (y === 0n) throw new ExprError(op === '//' ? 'ZeroDivisionError: integer division or modulo by zero' : 'ZeroDivisionError: integer modulo by zero');
          var q = x / y, r = x % y;
          if (r !== 0n && ((r < 0n) !== (y < 0n))) { q -= 1n; r += y; }
          return { f: false, v: op === '//' ? q : r };
        }
        if (op === '**') {
          if (y < 0n) { if (x === 0n) throw new ExprError('ZeroDivisionError: zero to a negative power'); return { f: true, v: Math.pow(Number(x), Number(y)) }; }
          if (y > 4000n) throw new ExprError('That power is too large to show here.');
          return { f: false, v: x ** y };
        }
      }
      var u = toNum(a), w = toNum(b);
      if (op === '+') return { f: true, v: u + w };
      if (op === '-') return { f: true, v: u - w };
      if (op === '*') return { f: true, v: u * w };
      if (op === '/') { if (w === 0) throw new ExprError('ZeroDivisionError: float division by zero'); return { f: true, v: u / w }; }
      if (op === '//' || op === '%') {
        if (w === 0) throw new ExprError(op === '//' ? 'ZeroDivisionError: float floor division by zero' : 'ZeroDivisionError: float modulo by zero');
        // CPython's float_divmod
        var md = u % w, dv = (u - md) / w;
        if (md) { if ((w < 0) !== (md < 0)) { md += w; dv -= 1; } }
        else { md = w < 0 ? -0 : 0; }
        var fd;
        if (dv) { fd = Math.floor(dv); if (dv - fd > 0.5) fd += 1; }
        else { var q0 = u / w; fd = (q0 < 0 || Object.is(q0, -0)) ? -0 : 0; }
        return { f: true, v: op === '//' ? fd : md };
      }
      if (op === '**') return { f: true, v: Math.pow(u, w) };
    } else {
      var p1 = a.v, p2 = b.v;
      if (op === '%') {
        if (anyF) throw new ExprError("error: invalid operands of types '" + (a.f ? 'double' : 'int') + "' and '" + (b.f ? 'double' : 'int') + "' to binary 'operator%' (% works only with integers; fmod from <cmath> works with doubles).");
        if (p2 === 0) throw new ExprError('Division by zero: the result is undefined (the program may crash).');
        return { f: false, v: p1 % p2 };
      }
      if (!anyF) {
        var r2;
        if (op === '+') r2 = p1 + p2;
        else if (op === '-') r2 = p1 - p2;
        else if (op === '*') r2 = p1 * p2;
        else if (op === '/') { if (p2 === 0) throw new ExprError('Division by zero: the result is undefined (the program may crash).'); r2 = Math.trunc(p1 / p2); }
        if (r2 > 2147483647 || r2 < -2147483648) throw new ExprError('The result is too large for an int (overflow).');
        return { f: false, v: r2 };
      }
      if (op === '+') return { f: true, v: p1 + p2 };
      if (op === '-') return { f: true, v: p1 - p2 };
      if (op === '*') return { f: true, v: p1 * p2 };
      if (op === '/') return { f: true, v: p1 / p2 };
    }
    throw new ExprError('Unknown operator ' + op);
  }
  function show(node, lang, target) {
    function wrap(n, s) { return n === target ? '<mark>' + s + '</mark>' : s; }
    function go(n) {
      if (n.k === 'num') return wrap(n, esc(n.txt));
      if (n.k === 'val') return wrap(n, esc(valStr(n.v, lang)));
      if (n.k === 'par') return wrap(n, '(' + go(n.e) + ')');
      if (n.k === 'un') return wrap(n, n.op + go(n.a));
      return wrap(n, go(n.a) + ' ' + n.op + ' ' + go(n.b));
    }
    return go(node);
  }
  function isLeaf(n) { return n.k === 'num' || n.k === 'val'; }
  function findNext(n) {
    if (isLeaf(n)) return n.k === 'num' ? null : null;
    if (n.k === 'par') return isLeaf(n.e) ? n : findNext(n.e);
    if (n.k === 'un') return isLeaf(n.a) ? n : findNext(n.a);
    if (!isLeaf(n.a)) return findNext(n.a);
    if (!isLeaf(n.b)) return findNext(n.b);
    return n;
  }
  function valueOf(n, lang) { return n.k === 'val' ? n.v : lit(n, lang); }
  function reduce(n, lang) {
    if (n.k === 'par') return valueOf(n.e, lang);
    if (n.k === 'un') {
      var a = valueOf(n.a, lang);
      if (n.op === '+') return a;
      return { f: a.f, v: -a.v };
    }
    return applyOp(n.op, valueOf(n.a, lang), valueOf(n.b, lang), lang);
  }
  function replaceNode(root, target, rep) {
    if (root === target) return rep;
    ['a', 'b', 'e'].forEach(function (k) { if (root[k]) root[k] = replaceNode(root[k], target, rep); });
    return root;
  }
  function describe(n, lang) {
    if (n.k === 'par') return 'Parentheses around a single value are dropped.';
    if (n.k === 'un') return 'Unary minus (negation).';
    var names = { '+': 'Addition', '-': 'Subtraction', '*': 'Multiplication', '/': 'Division', '//': 'Floor division', '%': 'Remainder (modulo)', '**': 'Exponent' };
    var d = names[n.op];
    var a = valueOf(n.a, lang), b = valueOf(n.b, lang);
    if (lang === 'py' && n.op === '/') d += ': / always gives a float in Python';
    if (lang === 'py' && n.op === '//') d += ': rounds down to the nearest whole number';
    if (lang === 'cpp' && n.op === '/' && !a.f && !b.f) d += ' of two ints: any fraction is dropped';
    if (lang === 'cpp' && n.op === '/' && (a.f || b.f)) d += ' with a double: the result is a double';
    return d + '.';
  }
  function evalSteps(src, lang) {
    var tree = parse(tokenize(src, lang), lang);
    var rows = [];
    if (isLeaf(tree)) return { rows: [], value: valueOf(tree, lang) };
    var guard = 0;
    while (!isLeaf(tree) && guard++ < 200) {
      var t = findNext(tree);
      var v = reduce(t, lang);
      rows.push({ expr: show(tree, lang, t), what: describe(t, lang), res: valStr(v, lang) });
      tree = replaceNode(tree, t, { k: 'val', v: v });
    }
    return { rows: rows, value: valueOf(tree, lang) };
  }
  function initExpr(box) {
    var lang = box.getAttribute('data-lang');
    var row = el('p', 'nc-row');
    var lab = el('label', '', 'Expression: ');
    var inp = el('input');
    inp.type = 'text'; inp.className = 'ex-in'; inp.spellcheck = false;
    inp.value = box.getAttribute('data-start') || '3 + 2 * 4';
    lab.appendChild(inp); row.appendChild(lab);
    var go = btn('Evaluate', 'run');
    row.appendChild(go);
    var chips = el('p', 'ex-chips', '<span class="ex-try">Try:</span> ');
    (box.getAttribute('data-examples') || '').split('|').forEach(function (s) {
      if (!s) return;
      var b = btn(esc(s), 'chip');
      b.addEventListener('click', function () { inp.value = s; upd(); });
      chips.appendChild(b);
    });
    var res = el('div', 'ex-res');
    res.setAttribute('aria-live', 'polite');
    box.appendChild(row); box.appendChild(chips); box.appendChild(res);
    function upd() {
      var s = inp.value.trim();
      if (!s) { res.innerHTML = ''; return; }
      try {
        var r = evalSteps(s, lang);
        var h = '<table class="ex-tab"><tr><th>Step</th><th>Expression (the highlighted part is evaluated next)</th><th>Result</th><th class="l">Why</th></tr>';
        r.rows.forEach(function (x, i) {
          h += '<tr><td>' + (i + 1) + '</td><td class="code">' + x.expr + '</td><td class="code">' + esc(x.res) + '</td><td class="l">' + esc(x.what) + '</td></tr>';
        });
        h += '</table>';
        var tname = r.value.f ? (lang === 'py' ? 'float' : 'double') : 'int';
        h += '<p class="ex-val">Value: <code>' + esc(valStr(r.value, lang)) + '</code> (type <code>' + tname + '</code>)</p>';
        res.innerHTML = h;
      } catch (e) {
        if (!(e instanceof ExprError)) throw e;
        res.innerHTML = '<p class="ex-err">' + esc(e.message) + '</p>';
      }
    }
    go.addEventListener('click', upd);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); upd(); } });
    upd();
    box.classList.add('live');
  }

  /* ---------- flowchart tracer ---------- */
  function initFlow(box) {
    var spec = JSON.parse(box.querySelector('script[type="application/json"]').textContent);
    var svg = box.querySelector('svg');
    var inputs = {};
    var form = el('p', 'nc-row');
    spec.inputs.forEach(function (d) {
      var lab = el('label', '', esc(d.label) + ': ');
      var inp = el('input');
      inp.type = 'number'; inp.value = d.value; inp.className = 'fl-in';
      lab.appendChild(inp); form.appendChild(lab);
      inputs[d.name] = inp;
    });
    var bStart = btn('Start', 'run'), bNext = btn('Next step &#9654;', 'nav next');
    form.appendChild(bStart); form.appendChild(bNext);
    var state = el('div', 'fl-state');
    state.setAttribute('aria-live', 'polite');
    box.insertBefore(form, box.firstChild);
    box.appendChild(state);
    var vars = {}, cur = null, out = [], done = true;
    function nodeEl(id) { return svg.querySelector('[data-node="' + id + '"]'); }
    function mark() {
      Array.prototype.forEach.call(svg.querySelectorAll('[data-node]'), function (g) { g.classList.toggle('on', g.getAttribute('data-node') === cur); });
      var n = cur ? spec.nodes[cur] : null;
      var vh = Object.keys(vars).map(function (k) { return '<code>' + esc(k) + ' = ' + esc(vars[k]) + '</code>'; }).join(' &nbsp; ');
      state.innerHTML = '<p><b>' + (n ? 'Now: ' + esc(n.say) : 'Enter the values and press Start.') + '</b></p>' +
        '<p>Variables: ' + (vh || '(none yet)') + '</p>' +
        '<p>Output: ' + (out.length ? out.map(function (o) { return '<code>' + esc(o) + '</code>'; }).join(' ') : '(nothing yet)') + '</p>';
      bNext.disabled = done;
    }
    function evalIn(expr) {
      var names = Object.keys(vars);
      var f = Function.apply(null, names.concat(['return (' + expr + ');']));
      return f.apply(null, names.map(function (k) { return vars[k]; }));
    }
    function enter(id) {
      cur = id;
      var n = spec.nodes[id];
      if (n.input) vars[n.input] = parseFloat(inputs[n.input].value);
      if (n.set) vars[n.set[0]] = evalIn(n.set[1]);
      if (n.print) out.push(n.print);
      if (n.end) done = true;
      mark();
    }
    bStart.addEventListener('click', function () {
      vars = {}; out = []; done = false;
      enter(spec.start);
    });
    bNext.addEventListener('click', function () {
      if (done) return;
      var n = spec.nodes[cur];
      var nx = n.test ? (evalIn(n.test) ? n.yes : n.no) : n.next;
      enter(nx);
    });
    mark();
    box.classList.add('live');
  }

  /* Build the editor or trace on request, keeping the original HTML as fallback. */
  var exampleNumber = 0;
  function initExample(primary) {
    if (primary.closest('.study-example')) return;
    var raw = primary.querySelector('pre.src').textContent.replace(/\n$/, '');
    var lang = primary.getAttribute('data-lang');
    var cell = primary.matches('.cell') ? primary : null;
    var trace = cell ? cell.nextElementSibling : primary;
    if (cell && (!trace || !trace.matches('.trace') ||
        trace.querySelector('pre.src').textContent.replace(/\n$/, '') !== raw ||
        trace.getAttribute('data-lang') !== lang)) trace = null;
    var wrap = el('div', 'study-example');
    primary.parentNode.insertBefore(wrap, primary);
    var reading = el('pre', 'code hl reading', highlight(raw, lang));
    reading.setAttribute('tabindex', '0');
    reading.setAttribute('aria-label', primary.getAttribute('data-title') || langName(lang) + ' example');
    var tools = el('div', 'study-tools');
    var actions = [];
    var current = null;
    wrap.appendChild(reading);
    wrap.appendChild(tools);
    function select(active) {
      current = active;
      reading.hidden = !!active;
      actions.forEach(function (a) {
        a.target.hidden = a !== active;
        a.control.setAttribute('aria-expanded', String(a === active));
        a.control.textContent = a === active ? 'Back to example' : a.label;
      });
      if (active && !active.ready) {
        active.start(active.target);
        active.ready = true;
      }
    }
    function option(target, label, start) {
      if (!target) return;
      var control = btn(label, 'study-link');
      if (!target.id) target.id = 'interactive-' + (++exampleNumber);
      control.setAttribute('aria-controls', target.id);
      var action = { target: target, control: control, label: label, start: start };
      tools.appendChild(control);
      wrap.appendChild(target);
      actions.push(action);
      control.addEventListener('click', function () {
        select(current === action ? null : action);
        var y = control.getBoundingClientRect().top;
        if (y < 0 || y > window.innerHeight - 36)
          control.scrollIntoView({block: current ? 'start' : 'center'});
      });
    }
    option(cell, 'Edit and run', initCell);
    option(trace, 'Step through', initTrace);
    select(null);
    wrap.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && current) {
        var button = current.control;
        select(null);
        button.focus();
      }
    });
  }

  function revealAnchor() {
    var target = document.getElementById(location.hash.slice(1));
    if (!target) return;
    for (var p = target.parentElement; p; p = p.parentElement) {
      if (p.tagName === 'DETAILS') p.open = true;
    }
    target.scrollIntoView({block: 'start'});
  }

  /* ---------- start ---------- */
  function all(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  function init() {
    all('pre.code[data-lang]', initStatic);
    all('.cell, .trace', initExample);
    all('.qc', initQuiz);
    all('button.tgl[data-target]', initToggle);
    all('.order', initOrder);
    all('.namechk', initNameCheck);
    all('.strx', initStrX);
    all('.exprs', initExpr);
    all('.flow', initFlow);
    revealAnchor();
    window.addEventListener('hashchange', revealAnchor);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ENGR103 = {
    highlight: highlight, checkName: checkName, CFG: CFG,
    traceLive: function (src, stdin) {
      return new Promise(function (res, rej) {
        pyRun({ src: src, stdin: stdin, mode: 'trace', started: function () {}, done: function (o, e, t) { res(t); }, fail: rej });
      });
    },
    exprValue: function (s, lang) {
      try { var r = evalSteps(s, lang); return [valStr(r.value, lang), r.value.f ? 'float' : 'int', r.rows.length]; }
      catch (e) { if (e instanceof ExprError) return ['ERROR', e.message]; throw e; }
    }
  };
})();
