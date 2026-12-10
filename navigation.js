(() => {
  const links = [...document.querySelectorAll('.day-nav a')];
  const views = links.map(link => document.getElementById(link.hash.slice(1)));
  const hero = document.querySelector('.hero');
  const main = document.querySelector('main');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let current = -1;
  let start = null;

  function syncFromHash(initial = false) {
    const target = document.getElementById(location.hash.slice(1));
    const index = views.findIndex(view => view.contains(target));
    if (index === -1) {
      if (initial || !location.hash) show(0);
      return;
    }
    show(index);
    if (target === views[index]) window.scrollTo(0, 0);
    else requestAnimationFrame(() => target.scrollIntoView());
  }

  function show(index, updateURL = false) {
    if (index === current) {
      if (updateURL) window.scrollTo(0, 0);
      return;
    }

    const previous = current;
    current = index;
    views.forEach((view, i) => {
      view.hidden = i !== index;
      if (i === index) links[i].setAttribute('aria-current', 'page');
      else links[i].removeAttribute('aria-current');
    });
    hero.hidden = index !== 0;
    if (updateURL) history.pushState(null, '', links[index].hash);
    window.scrollTo(0, 0);

    if (previous !== -1 && !reducedMotion.matches) {
      views[index].animate(
        [{ opacity: .8, transform: 'translateX(' + (index > previous ? 10 : -10) + 'px)' },
          { opacity: 1, transform: 'translateX(0)' }],
        { duration: 150, easing: 'ease-out' }
      );
    }
  }

  links.forEach((link, index) => {
    let tapStart = null;
    link.addEventListener('pointerdown', event => {
      tapStart = event.pointerType === 'touch' && event.isPrimary ? event : null;
    });
    link.addEventListener('pointercancel', () => { tapStart = null; });
    link.addEventListener('pointerup', event => {
      if (tapStart && event.pointerId === tapStart.pointerId &&
          Math.abs(event.clientX - tapStart.clientX) < 12 &&
          Math.abs(event.clientY - tapStart.clientY) < 12) {
        show(index, true);
      }
      tapStart = null;
    });
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(index, true);
    });
  });

  window.addEventListener('hashchange', () => syncFromHash());

  document.querySelector('footer a[href="#top"]').addEventListener('click', event => {
    event.preventDefault();
    window.scrollTo(0, 0);
  });
  document.querySelector('.skip').addEventListener('click', event => {
    event.preventDefault();
    main.focus();
  });

  for (const area of [main, hero]) {
    area.classList.add('swipe-content');
    area.addEventListener('touchstart', event => {
      start = event.touches.length === 1 && !event.target.closest('.map-viewport') ? event.touches[0] : null;
    }, { passive: true });
    area.addEventListener('touchcancel', () => { start = null; }, { passive: true });
    area.addEventListener('touchend', event => {
      const first = start;
      const last = event.changedTouches[0];
      start = null;
      if (!first || !last || first.identifier !== last.identifier) return;

      const dx = last.clientX - first.clientX;
      const dy = last.clientY - first.clientY;
      if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.25) return;

      const index = current + (dx < 0 ? 1 : -1);
      if (index < 0 || index >= views.length) return;
      show(index, true);
    }, { passive: true });
  }

  history.scrollRestoration = 'manual';
  syncFromHash(true);
})();
