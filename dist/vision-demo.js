const replay = new URL('./assets/vision-replay.mp4', import.meta.url);
const poster = new URL('./assets/vision-first-frame.webp', import.meta.url);
const stages = [
  {
    label: 'Helmet detected',
    at: 0,
    headline: 'A single track, with helmet evidence',
    detail: 'The scripted detector supplies the boxes. ByteTrack keeps the generated worker on one track, and the helmet evidence is associated with that track.',
  },
  {
    label: 'Helmet cue changes',
    at: 1.8,
    headline: 'Missing-helmet evidence enters the window',
    detail: 'The detector fixture switches to a missing-helmet cue at 1.8 s. The PPE rule waits for enough repeated evidence before generating an alert.',
  },
  {
    label: 'Alert recorded',
    at: 2.1,
    headline: 'One PPE event was stored at 2.1 s',
    detail: 'The run wrote a helmet violation to SQLite for Worker #1 at frame 21. The same stored event feeds the incident report.',
  },
];

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function mountVision(root) {
  const controller = new AbortController();
  const options = { signal: controller.signal };
  const panel = element('section', 'demo-panel vf-demo vf-vision');
  const choices = element('div', 'demo-controls vf-controls');
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Replay checkpoints');
  const content = element('div', 'vf-layout');
  const video = element('video', 'vf-media');
  video.controls = true;
  video.preload = 'metadata';
  video.playsInline = true;
  video.muted = true;
  video.poster = poster.href;
  video.setAttribute('aria-label', 'Generated VisionGuard replay with a helmet alert');
  const replayLink = element('a', 'vf-link', 'Open the synthetic replay');
  replayLink.href = replay.href;
  const mediaError = element('p', 'demo-muted', 'This browser could not load the embedded replay.');
  mediaError.hidden = true;
  video.append(replayLink);
  function showMediaError() {
    mediaError.hidden = false;
    mediaError.append(' ', replayLink);
  }
  video.addEventListener('error', showMediaError, options);

  const aside = element('div', 'vf-inspector');
  const summary = element('div', 'vf-stage');
  summary.setAttribute('aria-live', 'polite');
  const time = element('p', 'vf-kicker');
  const heading = element('h3', 'vf-heading');
  const detail = element('p', 'vf-detail');
  summary.append(time, heading, detail);
  const facts = element('dl', 'vf-facts');
  for (const [label, value] of [['Input', 'Generated frames'], ['Recorded events', '1 PPE violation']]) {
    const pair = element('div', 'vf-fact');
    pair.append(element('dt', '', label), element('dd', '', value));
    facts.append(pair);
  }
  aside.append(summary, facts);
  const media = element('div', 'vf-media-wrap');
  media.append(video, mediaError);
  content.append(media, aside);
  panel.append(choices, content, element('p', 'demo-muted vf-note',
    'This replay demonstrates tracking, the PPE rule, and event storage with scripted detections. It does not measure real-world detector accuracy.'));

  let current = -1;
  let pendingSeek = null;
  let loadedReplay;
  const buttons = stages.map((stage, index) => {
    const button = element('button', 'vf-choice', stage.label);
    button.type = 'button';
    button.addEventListener('click', () => {
      video.pause();
      const position = index === 0 ? 0 : stage.at + 0.06;
      if (video.readyState >= 1) video.currentTime = position;
      else pendingSeek = position;
      show(index);
    }, options);
    choices.append(button);
    return button;
  });

  function show(index) {
    if (current === index) return;
    current = index;
    const stage = stages[index];
    time.textContent = `${stage.at.toFixed(1)} s`;
    heading.textContent = stage.headline;
    detail.textContent = stage.detail;
    buttons.forEach((button, candidate) => button.setAttribute('aria-pressed', String(candidate === index)));
  }

  video.addEventListener('loadedmetadata', () => {
    if (pendingSeek !== null) {
      video.currentTime = pendingSeek;
      pendingSeek = null;
    }
  }, options);
  video.addEventListener('timeupdate', () => {
    if (pendingSeek !== null || video.seeking) return;
    const position = video.currentTime;
    show(position >= stages[2].at ? 2 : position >= stages[1].at ? 1 : 0);
  }, options);

  root.replaceChildren(panel);
  show(0);
  // Load the small clip as a blob so checkpoint seeks also work on static hosts without range requests.
  fetch(replay, options).then(response => {
    if (!response.ok) throw new Error('Replay unavailable');
    return response.blob();
  }).then(blob => {
    if (controller.signal.aborted) return;
    loadedReplay = URL.createObjectURL(blob);
    video.src = loadedReplay;
  }).catch(() => {
    if (!controller.signal.aborted) showMediaError();
  });

  return () => {
    controller.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    if (loadedReplay) URL.revokeObjectURL(loadedReplay);
  };
}
