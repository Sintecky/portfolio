(() => {
  const viewer = document.querySelector('#viewer');
  const stage = viewer.querySelector('.stage');
  const template = document.querySelector('#buttons');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const players = [];
  let expanded = null;

  // Native controls remain usable if this browser cannot show the larger player.
  if (!viewer.showModal || !('IntersectionObserver' in window)) return;

  const start = video => {
    const attempt = video.play();
    if (attempt) attempt.catch(() => { /* The play button remains available. */ });
  };

  function updatePlayback() {
    for (const player of players) {
      if (expanded === player) continue;
      const wantsPlayback = player.requested ?? !motion.matches;
      const active = player.visible && !document.hidden && !expanded;
      if (wantsPlayback && active) start(player.video);
      else player.video.pause();
    }
  }

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const current = players.find(p => p.screen === entry.target);
      current.visible = entry.isIntersecting && entry.intersectionRatio >= .12;
    }
    updatePlayback();
  }, { threshold: [0, .12] });

  function openViewer(player) {
    if (expanded) return;
    expanded = player;
    const { video } = player;
    viewer.querySelector('#expanded-title').textContent = player.name;
    updatePlayback();
    video.controls = true;
    stage.append(video);
    viewer.showModal();
    start(video);
  }

  viewer.querySelector('.dismiss').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => {
    if (!expanded) return;
    const { video, screen, enlarge } = expanded;
    video.controls = false;
    screen.append(video);
    expanded = null;
    updatePlayback();
    enlarge.focus({ preventScroll: true });
  });

  for (const project of document.querySelectorAll('.project')) {
    const name = project.dataset.name;
    const video = project.querySelector('video');
    const screen = project.querySelector('.screen');
    project.querySelector('.caption').append(template.content.cloneNode(true));
    const toggle = project.querySelector('.toggle');
    const enlarge = project.querySelector('.expand');
    const playLabel = toggle.getAttribute('aria-label');
    const expandLabel = enlarge.getAttribute('aria-label');
    const player = { name, screen, video, enlarge, requested: null, visible: false };
    players.push(player);

    function syncButton() {
      const text = video.paused ? playLabel : toggle.dataset.pause;
      toggle.setAttribute('aria-label', text + ' — ' + name);
      toggle.title = text;
      toggle.querySelector('use').setAttribute('href', video.paused ? '#play' : '#pause');
    }
    toggle.addEventListener('click', () => {
      player.requested = video.paused;
      if (player.requested) start(video);
      else video.pause();
    });
    enlarge.setAttribute('aria-label', expandLabel + ' — ' + name);
    enlarge.title = expandLabel;
    enlarge.addEventListener('click', () => openViewer(player));
    video.addEventListener('click', () => {
      if (!expanded) openViewer(player);
    });
    video.addEventListener('play', syncButton);
    video.addEventListener('pause', syncButton);
    video.muted = true;
    video.controls = false;
    screen.style.backgroundImage = 'url("' + video.getAttribute('poster') + '")';
    screen.style.backgroundSize = 'cover';
    project.classList.add('interactive');
    syncButton();
    observer.observe(screen);
  }

  document.addEventListener('visibilitychange', updatePlayback);
  motion.addEventListener?.('change', updatePlayback);
})();
