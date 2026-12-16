// The shared reader runs as a deferred script. Keep IE 425 additions local.
document.addEventListener('DOMContentLoaded', () => {
  const enter = document.querySelector('.reader-switch');
  const toc = document.querySelector('.reader-bar nav[aria-label="Lesson contents"]');
  if (!enter || !toc) return;

  const lessons = [
    ["intro", "Introduction to operations research"],
    ["lp-formulations", "Linear programming formulations"],
    ["ip-nlp-formulations", "Integer and nonlinear programming"],
    ["computer", "Solving models with Excel and Python"],
    ["graphical", "The graphical method"],
    ["simplex", "The simplex method"],
    ["sensitivity", "Sensitivity analysis and uncertainty"],
    ["networks", "Network optimization"],
    ["metaheuristics", "Metaheuristics"]
  ];
  const index = document.createElement('details');
  index.className = 'lesson-index';
  const summary = document.createElement('summary');
  summary.textContent = 'All ' + lessons.length + ' lessons';
  index.append(summary);
  const number = Number(document.querySelector('.study-links span').textContent.split(' ')[1]);
  lessons.forEach(([slug, title], i) => {
    const link = document.createElement('a');
    link.textContent = (i + 1) + '. ' + title;
    if (i + 1 === number) {
      link.href = '#toptitle';
      link.setAttribute('aria-current', 'page');
    } else {
      link.href = '../' + slug + '/index.html?view=book';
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
});
