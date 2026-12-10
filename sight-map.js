(() => {
  const viewport = document.querySelector('.map-viewport');
  const inline = document.querySelector('.map-inline');
  const stage = viewport.querySelector('.map-stage');
  const sheet = viewport.querySelector('.map-sheet');
  const dialog = document.querySelector('.map-fullscreen');
  const opener = document.querySelector('.map-open');
  const zoomOut = dialog.querySelector('[data-map-zoom="out"]');
  const zoomIn = dialog.querySelector('[data-map-zoom="in"]');
  const canvas = viewport.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const air = '#246d8e';
  const green = '#3f8059';
  const orange = '#ca6a28';
  const blue = '#4497c5';
  const purple = '#8c4b99';
  const brown = '#9a542e';

  ctx.scale(2, 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  function path(points, color, width) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  // A soft river and street traces keep the geographical context behind the rail lines.
  ctx.beginPath();
  ctx.moveTo(-30, 410);
  ctx.bezierCurveTo(100, 402, 128, 589, 244, 603);
  ctx.bezierCurveTo(363, 618, 413, 548, 462, 551);
  ctx.bezierCurveTo(536, 551, 565, 496, 660, 502);
  ctx.bezierCurveTo(831, 515, 893, 506, 1025, 413);
  ctx.lineWidth = 38;
  ctx.strokeStyle = '#d9e9e7';
  ctx.stroke();
  const streets = [
    [[0, 130], [136, 171], [310, 142], [442, 220], [672, 190], [865, 159], [1000, 183]],
    [[0, 210], [157, 236], [296, 241], [392, 285], [526, 259], [747, 258], [1000, 310]],
    [[55, 0], [87, 117], [154, 253], [177, 373], [224, 512]],
    [[216, 0], [235, 82], [269, 193], [260, 277], [326, 395], [322, 524]],
    [[346, 18], [345, 190], [381, 338], [403, 428], [459, 540]],
    [[610, 6], [613, 101], [629, 212], [650, 341], [684, 452]],
    [[0, 525], [72, 589], [137, 677], [168, 760]],
    [[258, 656], [393, 638], [506, 672], [640, 650], [822, 655], [1000, 620]],
    [[461, 612], [495, 650], [523, 760]], [[765, 548], [768, 622], [738, 760]],
    [[958, 518], [944, 602], [924, 667], [938, 760]]
  ];
  streets.forEach(points => path(points, '#eadeca', 2));

  const tracks = [
    { color: air, points: [[100, 380], [500, 380], [555, 435], [555, 457], [582, 484], [645, 484]], stops: [[100, 380], [257, 380], [555, 457, purple], [645, 484]] },
    { color: green, points: [[500, 380], [590, 290], [900, 290], [974, 364], [974, 541], [950, 565]], stops: [[572, 308], [590, 290], [690, 290, orange], [790, 290], [900, 290, blue], [950, 565]] },
    { color: green, points: [[500, 380], [500, 518], [557, 575], [846, 575]], stops: [[500, 502, brown], [640, 575], [846, 575]] },
    { color: orange, points: [[690, 290], [690, 227], [615, 152], [400, 152]], stops: [[400, 152], [565, 152]] },
    { color: blue, points: [[900, 290], [900, 395], [835, 460], [750, 460]], stops: [[900, 395], [750, 460]] },
    { color: brown, points: [[500, 502], [447, 555], [190, 555]], stops: [[190, 555]] },
    { color: purple, points: [[555, 457], [555, 563], [528, 590], [405, 590]], stops: [[405, 590]] }
  ];

  ctx.setLineDash([3, 5]);
  [
    [[100, 380], [100, 328]], [[500, 380], [414, 341], [337, 312]],
    [[500, 380], [398, 437], [316, 460]], [[500, 380], [408, 315], [360, 218], [240, 182]],
    [[400, 152], [400, 114]], [[565, 152], [551, 115]], [[565, 152], [636, 134], [710, 113]],
    [[790, 290], [772, 255]], [[900, 290], [920, 254]],
    [[750, 460], [750, 438]], [[640, 575], [640, 633]], [[846, 575], [846, 633]],
    [[572, 308], [515, 277], [472, 266]], [[645, 484], [604, 475]],
    [[190, 555], [166, 529]], [[405, 590], [405, 628]], [[950, 565], [917, 520]]
  ].forEach(points => path(points, '#9b7454', 2));
  ctx.setLineDash([]);
  tracks.forEach(track => {
    path(track.points, '#fffaf0', 12);
    path(track.points, track.color, 6);
  });
  tracks.forEach(track => track.stops.forEach(([x, y, transfer]) => {
    ctx.beginPath();
    ctx.arc(x, y, transfer ? 8 : 6, 0, Math.PI * 2);
    ctx.fillStyle = transfer || '#fffaf0';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = track.color;
    ctx.stroke();
    if (transfer) {
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#fffaf0';
      ctx.fill();
    }
  }));

  const panLimit = () => viewport.scrollWidth - viewport.clientWidth;
  let lastWidth = 0;
  let zoom = 1;
  let fitMode = true;
  let inlinePosition;
  let lastPlace;
  let pendingReturn;
  let pointerStart;
  let openedOnTouch = false;

  const pagePosition = () => ({ x: viewport.scrollLeft, y: window.scrollY });
  const fitScale = () => Math.min(1, viewport.clientWidth / sheet.offsetWidth, viewport.clientHeight / sheet.offsetHeight);
  const stageOffset = (available, used) => Math.max(0, (available - used) / 2);
  const mapPosition = () => ({
    zoom,
    fitMode,
    x: (viewport.scrollLeft + viewport.clientWidth / 2 - stageOffset(viewport.clientWidth, stage.offsetWidth)) / zoom,
    y: (viewport.scrollTop + viewport.clientHeight / 2 - stageOffset(viewport.clientHeight, stage.offsetHeight)) / zoom
  });

  function scaleMap(scale, center = null) {
    const width = sheet.offsetWidth;
    const height = sheet.offsetHeight;
    const fit = fitScale();
    zoom = Math.min(2, Math.max(fit, scale));
    stage.style.width = width * zoom + 'px';
    stage.style.height = height * zoom + 'px';
    stage.style.setProperty('--map-scale', zoom);
    viewport.scrollLeft = (center?.x ?? width / 2) * zoom + stageOffset(viewport.clientWidth, stage.offsetWidth) - viewport.clientWidth / 2;
    viewport.scrollTop = (center?.y ?? height / 2) * zoom + stageOffset(viewport.clientHeight, stage.offsetHeight) - viewport.clientHeight / 2;
    zoomOut.disabled = zoom <= fit + .001;
    zoomIn.disabled = zoom >= 2;
  }

  function openMap(saved = null) {
    inlinePosition = pagePosition();
    dialog.append(viewport);
    dialog.showModal();
    fitMode = saved?.fitMode ?? true;
    scaleMap(fitMode ? fitScale() : saved.zoom, saved);
  }

  function closeMap(restorePage) {
    inline.append(viewport);
    stage.removeAttribute('style');
    dialog.close();
    viewport.scrollLeft = inlinePosition.x;
    if (restorePage) {
      window.scrollTo(0, inlinePosition.y);
      opener.focus({ preventScroll: true });
    }
  }

  new ResizeObserver(() => {
    if (dialog.open) {
      if (fitMode) scaleMap(fitScale());
      return;
    }
    const width = viewport.clientWidth;
    if (width && width !== lastWidth) viewport.scrollLeft = panLimit() / 2;
    if (width) lastWidth = width;
  }).observe(viewport);

  opener.addEventListener('click', () => openMap());
  dialog.querySelector('.map-close').addEventListener('click', () => closeMap(true));
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    closeMap(true);
  });
  dialog.querySelector('[data-map-zoom="fit"]').addEventListener('click', () => {
    fitMode = true;
    scaleMap(fitScale());
  });
  zoomOut.addEventListener('click', () => {
    const center = mapPosition();
    fitMode = zoom / 1.5 <= fitScale() + .001;
    scaleMap(zoom / 1.5, fitMode ? null : center);
  });
  zoomIn.addEventListener('click', () => {
    fitMode = false;
    scaleMap(zoom * 1.5, mapPosition());
  });

  viewport.addEventListener('pointerdown', event => {
    openedOnTouch = false;
    pointerStart = { x: event.clientX, y: event.clientY, left: viewport.scrollLeft, top: viewport.scrollTop };
  });
  const wasDrag = event => pointerStart && (
    Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) > 8 ||
    Math.abs(viewport.scrollLeft - pointerStart.left) + Math.abs(viewport.scrollTop - pointerStart.top) > 8
  );
  viewport.addEventListener('pointerup', event => {
    if (event.pointerType !== 'touch' || !event.isPrimary || dialog.open || wasDrag(event)) return;
    // Mobile browsers can retarget a tap in empty space to a nearby link.
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (sheet.contains(hit) && !hit.closest('.map-place')) {
      openedOnTouch = true;
      openMap();
    }
  });
  viewport.addEventListener('click', event => {
    if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (openedOnTouch && event.detail) {
      event.preventDefault();
      return;
    }
    const link = event.target.closest('.map-place');
    if (!link) {
      if (!dialog.open && !wasDrag(event) && sheet.contains(event.target)) openMap();
      return;
    }
    event.preventDefault();
    lastPlace = {
      hash: link.hash,
      inline: dialog.open ? inlinePosition : pagePosition(),
      full: dialog.open ? mapPosition() : null
    };
    if (dialog.open) closeMap(false);
    const target = document.getElementById(link.hash.slice(1));
    if (location.hash === link.hash) target.scrollIntoView();
    else location.hash = link.hash;
    requestAnimationFrame(() => {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    });
  });

  document.querySelectorAll('.map-back').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      pendingReturn = lastPlace?.hash === location.hash ? lastPlace : null;
    });
  });
  window.addEventListener('hashchange', () => {
    if (location.hash !== '#travel-map') return;
    const saved = pendingReturn;
    pendingReturn = null;
    requestAnimationFrame(() => {
      if (saved) {
        window.scrollTo(0, saved.inline.y);
        viewport.scrollLeft = saved.inline.x;
      }
      if (saved?.full) openMap(saved.full);
      else viewport.focus({ preventScroll: true });
    });
  });

  document.querySelectorAll('[data-map-pan]').forEach(button => {
    const pan = () => {
      viewport.scrollLeft = panLimit() * Number(button.dataset.mapPan);
    };
    button.addEventListener('click', pan);
    button.addEventListener('pointerup', event => {
      if (event.pointerType === 'touch') pan();
    });
  });
})();
