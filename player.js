(() => {
  const section = document.querySelector('.projects');
  const slides = [...section.querySelectorAll('.project')];
  const track = section.querySelector('#slides');
  const nav = section.querySelector('.carousel-nav');
  const viewer = document.querySelector('#viewer');
  const en = document.documentElement.lang === 'en';
  const label = (ru, english) => en ? english : ru;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0;
  let animate = !motion.matches && !navigator.connection?.saveData;
  let inView = !('IntersectionObserver' in window);
  let returnTo = null;
  let touch = null;

  // Fetch only the active GIF, and let the full videos load on request.
  for (const slide of slides) {
    const img = slide.querySelector('img');
    img.dataset.cover = img.getAttribute('src');
    img.addEventListener('error', () => {
      if (img.getAttribute('src') === img.dataset.loop) {
        img.src = img.dataset.cover;
        slide.querySelector('.toggle').hidden = true;
      }
    });
  }
  function updateMotion() {
    for (const slide of slides) {
      const img = slide.querySelector('img');
      const playing = animate && !slide.hidden && inView && !document.hidden && !viewer.open;
      const src = playing ? img.dataset.loop : img.dataset.cover;
      if (img.getAttribute('src') !== src) img.src = src;
      const toggle = slide.querySelector('.toggle');
      toggle.title = animate ? label('Остановить GIF', 'Stop GIF') : label('Воспроизвести GIF', 'Play GIF');
      toggle.setAttribute('aria-label', toggle.title + ' — ' + slide.dataset.name);
      toggle.querySelector('use').setAttribute('href', animate ? '#pause' : '#play');
    }
  }
  function show(n) {
    index = (n + slides.length) % slides.length;
    slides.forEach((s, i) => {s.hidden = i !== index;});
    nav.querySelector('.position span').textContent = index + 1;
    updateMotion();
  }
  nav.querySelector('.next').onclick = () => show(index+1);
  nav.querySelector('.previous').onclick = () => show(index-1);
  section.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const focusInside = track.contains(e.target);
    show({ArrowLeft:index-1, ArrowRight:index+1, Home:0, End:slides.length-1}[e.key]);
    if (focusInside) slides[index].querySelector('.expand').focus({preventScroll:true});
  });
  track.addEventListener('touchstart', e => {
    touch = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  track.addEventListener('touchcancel', () => {touch = null;});
  track.addEventListener('touchmove', e => {
    if (!touch || !e.cancelable) return;
    const dx = Math.abs(e.touches[0].clientX - touch.clientX);
    const dy = Math.abs(e.touches[0].clientY - touch.clientY);
    // Keep vertical scrolling native and stop horizontal swipes from starting a fling.
    if (dx > 8 && dx > 1.6*dy) e.preventDefault();
  }, {passive:false});
  track.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < 1.6*Math.abs(dy)) return;
    show(index + (dx < 0 ? 1 : -1));
  }, {passive:true});
  for (let i=0; i<slides.length; i++) {
    const slide = slides[i];
    slide.setAttribute('aria-label', label('Проект ', 'Project ') + (i+1) + label(' из ', ' of ') + slides.length + ' — ' + slide.dataset.name);
    slide.removeAttribute('aria-labelledby');
    const toggle = slide.querySelector('.toggle');
    toggle.hidden = false;
    toggle.onclick = () => { animate = !animate; updateMotion(); };
    const link = slide.querySelector('.expand');
    if (!viewer.showModal) continue;
    link.setAttribute('aria-haspopup','dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || event.button) return;
      event.preventDefault();
      returnTo = link;
      const video = document.createElement('video');
      video.controls = video.loop = video.muted = video.playsInline = true;
      video.setAttribute('aria-label', link.getAttribute('aria-label'));
      video.poster = slide.querySelector('img').dataset.cover;
      video.src = link.href;
      viewer.querySelector('#expanded-title').textContent = slide.dataset.name;
      viewer.querySelector('.stage').replaceChildren(video);
      viewer.showModal();
      updateMotion();
      video.play().catch(() => {});
    });
  }
  viewer.querySelector('.dismiss').onclick = () => viewer.close();
  viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
  viewer.addEventListener('close', () => {
    const video = viewer.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.remove();
    }
    returnTo?.focus({preventScroll:true});
    updateMotion();
  });
  show(0);
  nav.hidden = false;
  section.classList.add('carousel');
  document.addEventListener('visibilitychange', updateMotion);
  motion.addEventListener?.('change', () => { animate = !motion.matches; updateMotion(); });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      updateMotion();
    });
    observer.observe(track);
  }
})();
