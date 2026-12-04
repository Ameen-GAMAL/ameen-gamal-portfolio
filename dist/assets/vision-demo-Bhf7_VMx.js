const replay = '/assets/vision-replay-d8WAFcn9.mp4';
const poster = '/assets/vision-first-frame-pTUx_DtV.webp';
const chapters = [
  {
    label: 'Helmet detected',
    start: 0,
    source: replay,
    title: 'A single track, with helmet evidence',
    detail: 'The scripted detector supplies the boxes. ByteTrack keeps the generated worker on one track, and the helmet evidence is associated with that track.',
  },
  {
    label: 'Helmet cue changes',
    start: 1.8,
    source: '/assets/vision-replay-cue.mp4',
    title: 'Missing-helmet evidence enters the window',
    detail: 'The detector fixture switches to a missing-helmet cue at 1.8 s. The PPE rule waits for enough repeated evidence before generating an alert.',
  },
  {
    label: 'Alert recorded',
    start: 2.1,
    source: '/assets/vision-replay-alert.mp4',
    title: 'One PPE event was stored at 2.1 s',
    detail: 'The run wrote a helmet violation to SQLite for Worker #1 at frame 21. The same stored event feeds the incident report.',
  },
];

function element(tag, className = '', text = '') {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function mountVision(root) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const panel = element('section', 'demo-panel vf-demo vf-vision');
  const controls = element('div', 'demo-controls vf-controls');
  controls.setAttribute('role', 'group');
  controls.setAttribute('aria-label', 'Replay checkpoints');

  const video = element('video', 'vf-media');
  video.controls = true;
  video.preload = 'auto';
  video.playsInline = true;
  video.muted = true;
  video.setAttribute('aria-label', 'Generated VisionGuard replay with a helmet alert');

  const failure = element('p', 'demo-muted', 'The embedded replay is unavailable. ');
  const direct = element('a', 'vf-link', 'Open the synthetic replay');
  direct.href = replay;
  failure.append(direct);
  failure.hidden = true;
  video.addEventListener('error', () => { failure.hidden = false; }, options);

  const position = element('p', 'demo-muted vf-note');
  const media = element('div', 'vf-media-wrap');
  media.append(video, position, failure);

  const inspector = element('div', 'vf-inspector');
  const state = element('div', 'vf-stage');
  state.setAttribute('aria-live', 'polite');
  const time = element('p', 'vf-kicker');
  const heading = element('h3', 'vf-heading');
  const detail = element('p', 'vf-detail');
  state.append(time, heading, detail);

  const facts = element('dl', 'vf-facts');
  for (const [label, value] of [['Input', 'Generated frames'], ['Recorded events', '1 PPE violation']]) {
    const pair = element('div', 'vf-fact');
    pair.append(element('dt', '', label), element('dd', '', value));
    facts.append(pair);
  }
  inspector.append(state, facts);
  const layout = element('div', 'vf-layout');
  layout.append(media, inspector);
  panel.append(controls, layout, element('p', 'demo-muted vf-note',
    'This replay demonstrates tracking, the PPE rule, and event storage with scripted detections. Detector accuracy on real-world footage was outside this example.'));

  let selected = chapters[0];
  let displayed;
  const buttons = chapters.map(chapter => {
    const button = element('button', 'vf-choice', chapter.label);
    button.type = 'button';
    button.addEventListener('click', () => loadChapter(chapter), options);
    controls.append(button);
    return button;
  });

  function showStage(chapter) {
    if (displayed === chapter) return;
    displayed = chapter;
    time.textContent = `${chapter.start.toFixed(1)} s`;
    heading.textContent = chapter.title;
    detail.textContent = chapter.detail;
  }

  // Each checkpoint has its own clip so it can start at the correct frame without a seek.
  function loadChapter(chapter) {
    selected = chapter;
    video.pause();
    video.poster = chapter.start === 0 ? poster : '';
    failure.hidden = true;
    video.src = chapter.source;
    position.textContent = chapter.start === 0
      ? 'Full six-second replay'
      : `Excerpt begins at ${chapter.start.toFixed(1)} s in the full replay.`;
    buttons.forEach((button, index) => button.setAttribute('aria-pressed', String(chapters[index] === selected)));
    showStage(chapter);
  }

  video.addEventListener('timeupdate', () => {
    const absoluteTime = selected.start + video.currentTime;
    const stage = absoluteTime >= chapters[2].start ? chapters[2]
      : absoluteTime >= chapters[1].start ? chapters[1] : chapters[0];
    showStage(stage);
  }, options);

  root.replaceChildren(panel);
  loadChapter(chapters[0]);
  return () => {
    controller.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
  };
}
