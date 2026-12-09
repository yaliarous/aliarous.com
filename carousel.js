(() => {
  const carousel = document.querySelector('.certification-carousel');
  if (!carousel) return;

  const track = carousel.querySelector('.certification-list');
  const cards = [...track.children];
  if (cards.length < 2) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const speed = 32; // Pixels per second, independent of display refresh rate.
  let step = 0;
  let groupWidth = 0;
  let position = 0;
  let lastWritten = 0;
  let previousTime;
  let resumeAt = 0;
  let focusPaused = false;
  let pointerDown = false;
  let drag = null;
  let settleTimer;

  // Identical groups on both ends make either wrap visually seamless.
  const copyGroup = () => {
    const group = document.createDocumentFragment();
    for (const card of cards) {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      group.append(copy);
    }
    return group;
  };
  track.prepend(copyGroup());
  track.append(copyGroup());
  track.querySelectorAll('img').forEach(image => { image.draggable = false; });

  const writePosition = (left) => {
    if (!groupWidth) return;
    position = groupWidth + ((left - groupWidth) % groupWidth + groupWidth) % groupWidth;
    track.scrollLeft = position;
    lastWritten = track.scrollLeft;
  };
  const measure = () => {
    const progress = step ? (track.scrollLeft - groupWidth) / step : 0;
    step = cards[1].offsetLeft - cards[0].offsetLeft;
    groupWidth = step * cards.length;
    writePosition(groupWidth + progress * step);
  };
  const takeControl = () => { resumeAt = performance.now() + 1500; };

  // Native touch/trackpad scrolling keeps its momentum; resume after it settles.
  track.addEventListener('scroll', () => {
    if (Math.abs(track.scrollLeft - lastWritten) < 1) return;
    position = track.scrollLeft;
    takeControl();
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      if (!pointerDown) writePosition(track.scrollLeft);
    }, 180);
  }, { passive: true });
  track.addEventListener('wheel', takeControl, { passive: true });
  track.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    pointerDown = true;
    takeControl();
    if (event.pointerType !== 'mouse') return;
    event.preventDefault();
    drag = { x: event.clientX, left: track.scrollLeft };
    track.classList.add('is-dragging');
    track.setPointerCapture(event.pointerId);
  });
  track.addEventListener('pointermove', (event) => {
    if (drag) writePosition(drag.left - (event.clientX - drag.x));
  });
  const release = () => {
    pointerDown = false;
    drag = null;
    track.classList.remove('is-dragging');
    takeControl();
  };
  track.addEventListener('pointerup', release);
  track.addEventListener('pointercancel', release);
  track.addEventListener('lostpointercapture', release);

  carousel.addEventListener('focusin', () => { focusPaused = true; });
  carousel.addEventListener('focusout', (event) => {
    if (!carousel.contains(event.relatedTarget)) focusPaused = false;
  });
  track.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End', ' '].includes(event.key)) return;
    event.preventDefault();
    takeControl();
    if (event.key === ' ') focusPaused = !focusPaused;
    else if (event.key === 'Home') writePosition(groupWidth);
    else if (event.key === 'End') writePosition(groupWidth + (cards.length - 1) * step);
    else writePosition(track.scrollLeft + (event.key === 'ArrowRight' ? step : -step));
  });
  window.addEventListener('resize', measure);

  const animate = (time) => {
    const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 64);
    previousTime = time;
    if (!reducedMotion.matches && !document.hidden && !focusPaused && !pointerDown && time >= resumeAt) {
      writePosition(position + speed * elapsed / 1000);
    }
    window.requestAnimationFrame(animate);
  };
  measure();
  carousel.classList.add('is-enhanced');
  window.requestAnimationFrame(animate);
})();
