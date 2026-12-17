// The course reader and the examples have already initialized on these pages.
(() => {
  // The first programming chapters group short quizzes in a disclosure.
  const quiz = document.querySelector('details#check');
  if (quiz) {
    const showQuiz = () => { quiz.open = true; };
    document.querySelector('.study-links a[href="#check"]')?.addEventListener('click', showQuiz);
    if (location.hash === '#check') showQuiz();
  }

  const enter = document.querySelector('.reader-switch');
  const toc = document.querySelector('.reader-bar nav[aria-label="Lesson contents"]');
  if (!enter || !toc) return;

  // Use course-relative paths so the preliminary chapters and both language
  // tracks work at any nesting depth, including links that omit index.html.
  const courses = {
    'ie425': [
      ["intro", "Introduction to operations research"],
      ["lp-formulations", "Linear programming formulations"],
      ["ip-nlp-formulations", "Integer and nonlinear programming"],
      ["computer", "Solving models with Excel and Python"],
      ["graphical", "The graphical method"],
      ["simplex", "The simplex method"],
      ["sensitivity", "Sensitivity analysis and uncertainty"],
      ["networks", "Network optimization"],
      ["metaheuristics", "Metaheuristics"]
    ],
    'ie521': [
      ["preliminaries", "Mathematical preliminaries"],
      ["preliminaries/proofs", "Mathematical language and proof techniques"],
      ["preliminaries/linear-algebra", "Linear algebra for linear programming"],
      ["preliminaries/real-analysis", "Real analysis for linear programming"],
      ["intro-lp", "Introduction to linear programming"],
      ["geometry", "The geometry of linear programming"],
      ["simplex-1", "The simplex method I"],
      ["simplex-2", "The simplex method II"]
    ],
    'engr103/python': [
      ["algorithms", "Algorithms and problem solving"],
      ["basics", "Input, output, variables, and operators"],
      ["strings", "Strings, escape sequences, and math functions"],
      ["functions", "Functions"],
      ["branching", "Conditionals and logical operators"],
      ["loops", "While and for loops"],
      ["lists", "Lists, strings, and formatting"],
      ["grids", "Two- and three-dimensional lists"],
      ["files", "Reading and writing CSV files"],
      ["plotting", "Plotting data"],
      ["review", "Final review"]
    ]
  };
  // Match the chapter order across languages, including the C++-specific titles.
  const cppTitles = {
    lists: 'Vectors, strings, and formatting',
    grids: 'Two- and three-dimensional vectors',
    plotting: 'Preparing data for plots'
  };
  courses['engr103/cpp'] = courses['engr103/python'].map(([slug, title]) =>
    [slug, cppTitles[slug] || title]);
  const path = location.pathname.replace(/index\.html$/, '');
  const course = Object.keys(courses).find(key => path.startsWith('/teaching/' + key + '/'));
  if (!course) return;
  const root = '/teaching/' + course + '/';
  const lessons = courses[course];
  const index = document.createElement('details');
  index.className = 'lesson-index';
  const summary = document.createElement('summary');
  summary.textContent = 'All ' + lessons.length + ' lessons';
  index.append(summary);
  lessons.forEach(([slug, title], i) => {
    const link = document.createElement('a');
    link.textContent = (i + 1) + '. ' + title;
    if (path === root + slug + '/') {
      link.href = '#toptitle';
      link.setAttribute('aria-current', 'page');
    } else {
      link.href = root + slug + '/index.html?view=book';
    }
    index.append(link);
  });
  toc.prepend(index);

  // Honor an explicit link even when the previous visit used Scroll view.
  const url = new URL(window.location.href);
  if (url.searchParams.get('view') === 'book') {
    if (!document.body.classList.contains('book-open')) enter.click();
    if (url.hash) {
      const follow = () => window.dispatchEvent(new Event('hashchange'));
      follow();
      window.addEventListener('load', follow, {once:true});
    }
    url.searchParams.delete('view');
    try { history.replaceState(history.state, '', url); } catch {}
  }
})();
